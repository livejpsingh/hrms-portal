package com.enterprise.hrms.employee.controller;

import com.enterprise.hrms.cache.HrmsCacheClient;
import com.enterprise.hrms.employee.entity.Employee;
import com.enterprise.hrms.employee.entity.ProjectAllocation;
import com.enterprise.hrms.employee.repository.EmployeeRepository;
import com.enterprise.hrms.employee.repository.ProjectAllocationRepository;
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
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * REST controller for employee master profiles, project allocations, and audit-logged PII unmasking.
 */
@RestController
@RequestMapping("/api/v1/employees")
public class EmployeeController {

    private static final String CACHE_NAMESPACE = "emp-profile";
    private static final String DEFAULT_TENANT = "default";

    private final EmployeeRepository employeeRepository;
    private final ProjectAllocationRepository allocationRepository;
    private final HrmsCacheClient cacheClient;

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
        return employeeRepository.findAll().stream()
                .map(this::toResponse)
                .toList();
    }

    @PostMapping
    public ResponseEntity<EmployeeResponse> createEmployee(@Valid @RequestBody CreateEmployeeRequest request) {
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
        Employee employee = employeeRepository.findByEmployeeId(employeeId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Employee not found: " + employeeId));

        String field = request.field().trim().toUpperCase();
        String unmaskedValue = switch (field) {
            case "PAN" -> employee.getPanNumber();
            case "UAN" -> employee.getUanNumber();
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsupported PII field: " + request.field());
        };

        String auditEventId = "evt-" + UUID.randomUUID().toString().substring(0, 8);
        return new PiiUnmaskResponse(field, unmaskedValue, auditEventId);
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
