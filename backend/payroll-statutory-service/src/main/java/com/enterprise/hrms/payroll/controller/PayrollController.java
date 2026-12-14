package com.enterprise.hrms.payroll.controller;

import com.enterprise.hrms.payroll.entity.PayrollRecord;
import com.enterprise.hrms.payroll.repository.EmployerEntityRepository;
import com.enterprise.hrms.payroll.repository.PayrollRecordRepository;
import com.enterprise.hrms.payroll.service.PayrollCalculationService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.context.request.RequestAttributes;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * REST controller for payroll batch runs, employee payslips, and EPFO ECR generation.
 */
@RestController
@RequestMapping("/api/v1/payroll")
public class PayrollController {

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
            "hr.ops@hrms.local", "EMP-1024",
            "hr.head@hrms.local", "EMP-0102",
            "finance@hrms.local", "EMP-0205"
    );

    private final EmployerEntityRepository employerEntityRepository;
    private final PayrollRecordRepository payrollRecordRepository;
    private final PayrollCalculationService calculationService;

    public PayrollController(
            EmployerEntityRepository employerEntityRepository,
            PayrollRecordRepository payrollRecordRepository,
            PayrollCalculationService calculationService
    ) {
        this.employerEntityRepository = employerEntityRepository;
        this.payrollRecordRepository = payrollRecordRepository;
        this.calculationService = calculationService;
    }

    @PostMapping("/batches/run")
    public ResponseEntity<PayrollBatchResponse> runBatch(@Valid @RequestBody PayrollBatchRequest request) {
        if (isEmployeeOnly(currentRequest())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "ROLE_EMPLOYEE is not permitted to run payroll batches");
        }
        employerEntityRepository.findByEmployerEntityId(request.employerEntityId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Employer entity not found: " + request.employerEntityId()));

        String batchId = "PAY-BATCH-" + request.payMonth().replace("-", "");
        long totalEmployees = payrollRecordRepository.countByEmployerEntityIdAndPayMonth(
                request.employerEntityId(), request.payMonth());

        return ResponseEntity.status(HttpStatus.ACCEPTED)
                .body(new PayrollBatchResponse(batchId, totalEmployees, "QUEUED_IN_KAFKA"));
    }

    @org.springframework.beans.factory.annotation.Value("${hrms.form16.directory:}")
    private String form16Directory;

    @GetMapping(value = "/form16/{documentId}", produces = MediaType.APPLICATION_PDF_VALUE)
    public ResponseEntity<org.springframework.core.io.Resource> downloadForm16(@PathVariable String documentId) {
        String employeeId = resolveCallerEmployeeId(currentRequest());
        if (!StringUtils.hasText(employeeId) || !documentId.matches("[A-Za-z0-9_-]{1,64}")
                || !employeeId.matches("[A-Za-z0-9_-]{1,64}")
                || payrollRecordRepository.findByEmployeeIdOrderByPayMonthDesc(employeeId).stream()
                        .noneMatch(row -> documentId.equals(row.getForm16DocId()))) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Form 16 not found");
        }
        if (!StringUtils.hasText(form16Directory)) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Form 16 archive is not configured");
        }
        var folder = java.nio.file.Path.of(form16Directory).resolve(employeeId);
        var file = folder.resolve(documentId + ".pdf");
        if (java.nio.file.Files.isSymbolicLink(folder)
                || !java.nio.file.Files.isRegularFile(file, java.nio.file.LinkOption.NOFOLLOW_LINKS)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Form 16 has not been issued");
        }
        return ResponseEntity.ok().cacheControl(org.springframework.http.CacheControl.noStore())
                .header("Content-Disposition", "attachment; filename=" + documentId + ".pdf")
                .body(new org.springframework.core.io.FileSystemResource(file));
    }

    @GetMapping("/my-payslips")
    public List<PayslipResponse> getMyPayslips(
            @RequestParam(defaultValue = "EMP1001") String employeeId,
            @RequestParam(required = false) String year
    ) {
        String effectiveEmployeeId = employeeId;
        HttpServletRequest httpRequest = currentRequest();
        if (isEmployeeOnly(httpRequest)) {
            String callerEmployeeId = resolveCallerEmployeeId(httpRequest);
            if (!StringUtils.hasText(callerEmployeeId)) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN, "Unable to resolve caller employee identity");
            }
            String explicitEmployeeIdParam = httpRequest.getParameter("employeeId");
            if (StringUtils.hasText(explicitEmployeeIdParam)) {
                if (!callerEmployeeId.equalsIgnoreCase(explicitEmployeeIdParam.trim())) {
                    throw new ResponseStatusException(
                            HttpStatus.FORBIDDEN, "ROLE_EMPLOYEE is not permitted to view another employee's payslips");
                }
            }
            effectiveEmployeeId = callerEmployeeId;
        }

        List<PayrollRecord> records = StringUtils.hasText(year)
                ? payrollRecordRepository.findByEmployeeIdAndPayMonthStartingWithOrderByPayMonthDesc(effectiveEmployeeId, year)
                : payrollRecordRepository.findByEmployeeIdOrderByPayMonthDesc(effectiveEmployeeId);

        return records.stream()
                .map(r -> new PayslipResponse(
                        r.getPayrollId(),
                        r.getPayMonth(),
                        r.getEmployerTan(),
                        r.getGrossEarnings(),
                        r.getTotalDeductions(),
                        r.getNetPay(),
                        r.getPayslipDocId(),
                        r.getForm16DocId()
                ))
                .toList();
    }

    @GetMapping(value = "/ecr/{payMonth}", produces = MediaType.TEXT_PLAIN_VALUE)
    public ResponseEntity<String> getEcrFile(@PathVariable String payMonth) {
        if (isEmployeeOnly(currentRequest())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "ROLE_EMPLOYEE is not permitted to download EPFO ECR files");
        }
        List<PayrollRecord> records = payrollRecordRepository.findByPayMonth(payMonth);
        if (records.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No payroll records found for payMonth: " + payMonth);
        }
        return ResponseEntity.ok(calculationService.generateEcrFile(records));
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
        if (request == null) {
            return null;
        }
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

    public record PayrollBatchRequest(
            @NotBlank String employerEntityId,
            @NotBlank String payMonth,
            boolean includeForm16
    ) {
    }

    public record PayrollBatchResponse(
            String batchId,
            long totalEmployees,
            String status
    ) {
    }

    public record PayslipResponse(
            String payrollId,
            String payMonth,
            String employerTan,
            BigDecimal grossEarnings,
            BigDecimal totalDeductions,
            BigDecimal netPay,
            String payslipDocId,
            String form16DocId
    ) {
    }
}
