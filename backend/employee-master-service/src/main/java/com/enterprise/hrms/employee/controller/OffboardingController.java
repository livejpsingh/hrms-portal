package com.enterprise.hrms.employee.controller;

import com.enterprise.hrms.employee.entity.OffboardingCase;
import com.enterprise.hrms.employee.repository.OffboardingCaseRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.context.request.RequestAttributes;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * REST controller for SCR-13: Resignation, Asset Clearance, and FnF Maker-Checker.
 */
@RestController
@RequestMapping("/api/v1/offboarding")
public class OffboardingController {

    private static final Set<String> ELEVATED_ROLES = Set.of(
            "ROLE_SUPER_ADMIN",
            "ROLE_HR_HEAD",
            "ROLE_HR_OPS",
            "ROLE_HR_RECRUITER",
            "ROLE_VP_HEAD",
            "ROLE_MANAGER",
            "ROLE_PRODUCT_MANAGER",
            "ROLE_FINANCE",
            "ROLE_PAYROLL_ADMIN",
            "ROLE_RISK_AUDITOR"
    );
    private static final Map<String, String> EMAIL_TO_EMPLOYEE_ID = Map.of(
            "admin@hrms.local", "EMP-0001",
            "employee@hrms.local", "EMP-3088",
            "arjun.mehta@hrms.local", "EMP1001",
            "hr.ops@hrms.local", "EMP-1024"
    );

    private final OffboardingCaseRepository repository;

    public OffboardingController(OffboardingCaseRepository repository) {
        this.repository = repository;
    }

    @GetMapping("/cases")
    public List<OffboardingCase> listCases() {
        HttpServletRequest request = currentRequest();
        if (isEmployeeOnly(request)) {
            String callerEmployeeId = resolveCallerEmployeeId(request);
            return callerEmployeeId == null
                    ? List.of()
                    : repository.findByEmployeeId(callerEmployeeId);
        }
        return repository.findAll();
    }

    @PostMapping("/resignations")
    public ResponseEntity<OffboardingCase> submitResignation(
            @Valid @RequestBody ResignationRequest request
    ) {
        HttpServletRequest httpRequest = currentRequest();
        if (isEmployeeOnly(httpRequest)) {
            String callerEmployeeId = resolveCallerEmployeeId(httpRequest);
            if (callerEmployeeId == null || !callerEmployeeId.equalsIgnoreCase(request.employeeId().trim())) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN, "Employees may only submit resignation for themselves");
            }
        }

        OffboardingCase entity = new OffboardingCase();
        entity.setCaseId("OFF-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase());
        entity.setEmployeeId(request.employeeId().trim());
        entity.setEmployeeName(request.employeeName().trim());
        entity.setLastWorkingDay(request.lastWorkingDay().trim());
        entity.setReason(request.reason());
        entity.setAssetClearance("PENDING");
        entity.setFnfStatus("PENDING_CHECKER");
        entity.setFnfAmount("INR 1,45,000");
        entity.setUpdatedAt(Instant.now());
        return ResponseEntity.status(HttpStatus.CREATED).body(repository.save(entity));
    }

    @PostMapping("/cases/{caseId}/fnf-decision")
    public OffboardingCase decideFnf(
            @PathVariable String caseId,
            @Valid @RequestBody FnfDecisionRequest request
    ) {
        HttpServletRequest httpRequest = currentRequest();
        if (isEmployeeOnly(httpRequest)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "ROLE_EMPLOYEE is not permitted to decide FnF settlement");
        }

        OffboardingCase entity = repository.findByCaseId(caseId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Offboarding case not found: " + caseId));
        entity.setFnfStatus(request.decision().trim().toUpperCase());
        if ("APPROVED".equalsIgnoreCase(request.decision())) {
            entity.setAssetClearance("CLEARED");
        }
        entity.setRemarks(request.remarks());
        entity.setUpdatedAt(Instant.now());
        return repository.save(entity);
    }

    private static HttpServletRequest currentRequest() {
        RequestAttributes attrs = RequestContextHolder.getRequestAttributes();
        if (attrs instanceof ServletRequestAttributes servletAttrs) {
            return servletAttrs.getRequest();
        }
        return null;
    }

    private static boolean isEmployeeOnly(HttpServletRequest request) {
        if (request == null) {
            return false;
        }
        String rolesHeader = request.getHeader("X-User-Roles");
        if (!StringUtils.hasText(rolesHeader)) {
            return false;
        }
        List<String> roles = Arrays.stream(rolesHeader.split(","))
                .map(String::trim)
                .filter(StringUtils::hasText)
                .map(String::toUpperCase)
                .toList();
        return roles.contains("ROLE_EMPLOYEE") && roles.stream().noneMatch(ELEVATED_ROLES::contains);
    }

    private static String resolveCallerEmployeeId(HttpServletRequest request) {
        String headerEmployeeId = request.getHeader("X-User-Employee-Id");
        if (StringUtils.hasText(headerEmployeeId)) {
            return headerEmployeeId.trim();
        }
        String email = request.getHeader("X-User-Email");
        String userId = request.getHeader("X-User-Id");
        String emailCandidate = StringUtils.hasText(email) ? email.trim()
                : (StringUtils.hasText(userId) && userId.contains("@") ? userId.trim() : null);

        if (emailCandidate != null) {
            String mapped = EMAIL_TO_EMPLOYEE_ID.get(emailCandidate.toLowerCase());
            if (mapped != null) {
                return mapped;
            }
        }
        if (StringUtils.hasText(userId) && !userId.contains("@")) {
            return userId.trim();
        }
        return null;
    }

    public record ResignationRequest(
            @NotBlank String employeeId,
            @NotBlank String employeeName,
            @NotBlank String lastWorkingDay,
            String reason
    ) {
    }

    public record FnfDecisionRequest(
            @NotBlank String decision,
            String remarks
    ) {
    }
}
