package com.enterprise.hrms.employee.controller;

import com.enterprise.hrms.employee.entity.OffboardingCase;
import com.enterprise.hrms.employee.repository.OffboardingCaseRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * REST controller for SCR-13: Resignation, Asset Clearance, and FnF Maker-Checker.
 */
@RestController
@RequestMapping("/api/v1/offboarding")
public class OffboardingController {

    private final OffboardingCaseRepository repository;

    public OffboardingController(OffboardingCaseRepository repository) {
        this.repository = repository;
    }

    @GetMapping("/cases")
    public List<OffboardingCase> listCases() {
        return repository.findAll();
    }

    @PostMapping("/resignations")
    public ResponseEntity<OffboardingCase> submitResignation(
            @Valid @RequestBody ResignationRequest request
    ) {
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
