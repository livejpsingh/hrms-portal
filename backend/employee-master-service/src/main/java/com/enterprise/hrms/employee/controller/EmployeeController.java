package com.enterprise.hrms.employee.controller;

import com.enterprise.hrms.cache.HrmsCacheClient;
import com.enterprise.hrms.employee.entity.Employee;
import com.enterprise.hrms.employee.entity.ProjectAllocation;
import com.enterprise.hrms.employee.repository.EmployeeRepository;
import com.enterprise.hrms.employee.repository.ProjectAllocationRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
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

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * REST controller for employee master profiles, project allocations, and audit-logged PII unmasking.
 */
@RestController
@RequestMapping("/api/v1/employees")
public class EmployeeController {

    private static final Logger log = LoggerFactory.getLogger(EmployeeController.class);
    private static final String CACHE_NAMESPACE = "emp-profile";
    private static final String DEFAULT_TENANT = "default";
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
    private static final HttpClient HTTP_CLIENT = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(2))
            .build();
    private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();

    private final EmployeeRepository employeeRepository;
    private final ProjectAllocationRepository allocationRepository;
    private final HrmsCacheClient cacheClient;

    @Value("${hrms.audit-log.url:}")
    private String auditLogServiceUrl = "";

    public EmployeeController(
            EmployeeRepository employeeRepository,
            ProjectAllocationRepository allocationRepository,
            HrmsCacheClient cacheClient
    ) {
        this.employeeRepository = employeeRepository;
        this.allocationRepository = allocationRepository;
        this.cacheClient = cacheClient;
    }

    @GetMapping("/{employeeId}")
    public EmployeeResponse getEmployee(@PathVariable String employeeId) {
        HttpServletRequest request = currentRequest();
        if (isEmployeeOnly(request)) {
            String callerEmployeeId = resolveCallerEmployeeId(request);
            if (callerEmployeeId == null || !callerEmployeeId.equalsIgnoreCase(employeeId)) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN, "Employees may only view their own employee profile");
            }
        }

        EmployeeResponse response = cacheClient.getOrLoad(
                CACHE_NAMESPACE,
                DEFAULT_TENANT,
                employeeId,
                EmployeeResponse.class,
                () -> employeeRepository.findByEmployeeId(employeeId)
                        .map(this::toResponse)
                        .orElse(null)
        );
        if (response == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Employee not found: " + employeeId);
        }
        return response;
    }

    @GetMapping
    public List<EmployeeResponse> listEmployees() {
        HttpServletRequest request = currentRequest();
        if (isEmployeeOnly(request)) {
            String callerEmployeeId = resolveCallerEmployeeId(request);
            if (callerEmployeeId == null) {
                return List.of();
            }
            return employeeRepository.findByEmployeeId(callerEmployeeId)
                    .map(this::toResponse)
                    .map(List::of)
                    .orElseGet(List::of);
        }
        return employeeRepository.findAll().stream()
                .map(this::toResponse)
                .toList();
    }

    @PostMapping
    public ResponseEntity<EmployeeResponse> createEmployee(@Valid @RequestBody CreateEmployeeRequest request) {
        if (isEmployeeOnly(currentRequest())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "ROLE_EMPLOYEE is not permitted to create employee records");
        }
        if (employeeRepository.existsByEmployeeId(request.employeeId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Employee already exists: " + request.employeeId());
        }

        Employee employee = new Employee();
        employee.setEmployeeId(request.employeeId());
        employee.setEmployerEntityId(request.employerEntityId());
        employee.setFullName(request.fullName());
        employee.setEmail(request.email());
        employee.setEmploymentType(StringUtils.hasText(request.employmentType()) ? request.employmentType() : "FTE");
        employee.setDesignation(request.designation());
        employee.setGrade(request.grade());
        employee.setPanNumber(request.panNumber());
        employee.setUanNumber(request.uanNumber());
        employee.setStatus("ACTIVE");

        Employee saved = employeeRepository.save(employee);

        if (request.allocation() != null) {
            ProjectAllocation allocation = new ProjectAllocation();
            allocation.setEmployeeId(saved.getEmployeeId());
            allocation.setAllocationType(request.allocation().allocationType());
            allocation.setClientCode(request.allocation().clientCode());
            allocation.setProjectCode(request.allocation().projectCode());
            allocation.setClientBgvCleared(request.allocation().clientBgvCleared());
            allocation.setStartDate(LocalDate.now());
            allocation.setActive(true);
            allocationRepository.save(allocation);
        }

        cacheClient.evict(CACHE_NAMESPACE, DEFAULT_TENANT, saved.getEmployeeId());
        return ResponseEntity.status(HttpStatus.CREATED).body(toResponse(saved));
    }

    @PostMapping("/{employeeId}/pii-unmask")
    public PiiUnmaskResponse unmaskPii(
            @PathVariable String employeeId,
            @Valid @RequestBody PiiUnmaskRequest request
    ) {
        HttpServletRequest httpRequest = currentRequest();
        if (isEmployeeOnly(httpRequest)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "ROLE_EMPLOYEE is not permitted to unmask PII");
        }

        Employee employee = employeeRepository.findByEmployeeId(employeeId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Employee not found: " + employeeId));

        String field = request.field().trim().toUpperCase();
        String unmaskedValue = switch (field) {
            case "PAN" -> employee.getPanNumber();
            case "UAN" -> employee.getUanNumber();
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsupported PII field: " + request.field());
        };

        String auditEventId = "evt-" + UUID.randomUUID().toString().substring(0, 8);
        emitPiiUnmaskAuditEvent(httpRequest, employeeId, field, request.reason(), auditEventId);
        return new PiiUnmaskResponse(field, unmaskedValue, auditEventId);
    }

    private void emitPiiUnmaskAuditEvent(
            HttpServletRequest httpRequest,
            String employeeId,
            String field,
            String reason,
            String auditEventId
    ) {
        if (auditLogServiceUrl == null || auditLogServiceUrl.isBlank()) {
            return;
        }
        try {
            String actorId = headerOrDefault(httpRequest, "X-User-Id", "SYSTEM_HR_OPS");
            String actorRoles = headerOrDefault(httpRequest, "X-User-Roles", "ROLE_HR_OPS");
            String correlationId = headerOrDefault(httpRequest, "X-Request-Id",
                    headerOrDefault(httpRequest, "traceparent", auditEventId));

            Map<String, Object> diff = new LinkedHashMap<>();
            diff.put("field", field);
            diff.put("reason", reason);
            diff.put("auditEventId", auditEventId);

            Map<String, Object> payload = new LinkedHashMap<>();
            payload.put("actorId", truncate(actorId, 64));
            payload.put("actorRoles", truncate(actorRoles, 256));
            payload.put("serviceName", "employee-master-service");
            payload.put("action", "PII_UNMASK");
            payload.put("entityType", "EMPLOYEE");
            payload.put("entityId", truncate(employeeId, 64));
            payload.put("diffJson", OBJECT_MAPPER.writeValueAsString(diff));
            payload.put("correlationId", truncate(correlationId, 64));

            String endpoint = stripTrailingSlashes(auditLogServiceUrl) + "/api/v1/audit/events";
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(endpoint))
                    .timeout(Duration.ofSeconds(2))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(OBJECT_MAPPER.writeValueAsString(payload)))
                    .build();
            HttpResponse<Void> resp = HTTP_CLIENT.send(req, HttpResponse.BodyHandlers.discarding());
            if (resp.statusCode() >= 400) {
                log.warn("Audit log emission returned status {} for PII unmask on {}", resp.statusCode(), employeeId);
            }
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            log.warn("Interrupted while emitting PII unmask audit event for {}: {}", employeeId, ex.getMessage());
        } catch (Exception ex) {
            log.warn("Non-fatal failure emitting PII unmask audit event for {}: {}", employeeId, ex.getMessage());
        }
    }

    private static String stripTrailingSlashes(String value) {
        int end = value.length();
        while (end > 0 && value.charAt(end - 1) == '/') {
            end--;
        }
        return value.substring(0, end);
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

    private String resolveCallerEmployeeId(HttpServletRequest request) {
        String headerEmployeeId = request.getHeader("X-User-Employee-Id");
        if (StringUtils.hasText(headerEmployeeId)) {
            return headerEmployeeId.trim();
        }
        String email = request.getHeader("X-User-Email");
        String userId = request.getHeader("X-User-Id");
        String emailCandidate = StringUtils.hasText(email) ? email.trim()
                : (StringUtils.hasText(userId) && userId.contains("@") ? userId.trim() : null);

        if (emailCandidate != null) {
            String mapped = employeeRepository.findAll().stream()
                    .filter(e -> e.getEmail() != null && e.getEmail().equalsIgnoreCase(emailCandidate))
                    .map(Employee::getEmployeeId)
                    .findFirst()
                    .orElseGet(() -> EMAIL_TO_EMPLOYEE_ID.get(emailCandidate.toLowerCase()));
            if (mapped != null) {
                return mapped;
            }
        }
        if (StringUtils.hasText(userId) && !userId.contains("@")) {
            return userId.trim();
        }
        return null;
    }

    private static String headerOrDefault(HttpServletRequest req, String name, String fallback) {
        if (req == null) {
            return fallback;
        }
        String value = req.getHeader(name);
        return StringUtils.hasText(value) ? value.trim() : fallback;
    }

    private static String truncate(String value, int maxLen) {
        if (value == null) {
            return null;
        }
        return value.length() <= maxLen ? value : value.substring(0, maxLen);
    }

    private EmployeeResponse toResponse(Employee employee) {
        AllocationSummary allocation = allocationRepository
                .findFirstByEmployeeIdAndActiveTrueOrderByCreatedAtDesc(employee.getEmployeeId())
                .map(a -> new AllocationSummary(
                        a.getAllocationType(),
                        a.getClientCode(),
                        a.getProjectCode(),
                        a.isClientBgvCleared()
                ))
                .orElse(null);

        return new EmployeeResponse(
                employee.getEmployeeId(),
                employee.getEmployerEntityId(),
                employee.getFullName(),
                employee.getEmploymentType(),
                employee.getDesignation(),
                employee.getGrade(),
                maskPan(employee.getPanNumber()),
                employee.getUanNumber(),
                allocation
        );
    }

    static String maskPan(String pan) {
        if (!StringUtils.hasText(pan) || pan.length() < 6) {
            return "****";
        }
        return pan.substring(0, 5) + "****" + pan.substring(pan.length() - 1);
    }

    public record AllocationSummary(
            String allocationType,
            String clientCode,
            String projectCode,
            boolean clientBgvCleared
    ) {
    }

    public record EmployeeResponse(
            String employeeId,
            String employerEntityId,
            String fullName,
            String employmentType,
            String designation,
            String grade,
            String panMasked,
            String uanNumber,
            AllocationSummary allocation
    ) {
    }

    public record CreateEmployeeRequest(
            @NotBlank String employeeId,
            @NotBlank String employerEntityId,
            @NotBlank String fullName,
            String email,
            String employmentType,
            String designation,
            String grade,
            String panNumber,
            String uanNumber,
            AllocationSummary allocation
    ) {
    }

    public record PiiUnmaskRequest(
            @NotBlank String field,
            @NotBlank String reason
    ) {
    }

    public record PiiUnmaskResponse(
            String field,
            String value,
            String auditEventId
    ) {
    }
}
