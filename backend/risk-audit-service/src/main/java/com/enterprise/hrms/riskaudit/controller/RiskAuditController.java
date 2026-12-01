package com.enterprise.hrms.riskaudit.controller;

import com.enterprise.hrms.riskaudit.entity.PreOnboardingRiskAudit;
import com.enterprise.hrms.riskaudit.service.RiskAuditService;
import com.enterprise.hrms.riskaudit.service.RiskAuditService.DecisionRequest;
import com.enterprise.hrms.riskaudit.service.RiskAuditService.DecisionResponse;
import com.enterprise.hrms.riskaudit.service.RiskAuditService.EvaluateRequest;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST controller exposing pre-onboarding risk audit queue, evaluation, and Maker-Checker decision endpoints.
 */
@RestController
@RequestMapping("/api/v1/risk-audit")
public class RiskAuditController {

    private final RiskAuditService riskAuditService;

    public RiskAuditController(RiskAuditService riskAuditService) {
        this.riskAuditService = riskAuditService;
    }

    @GetMapping("/queue")
    public Page<PreOnboardingRiskAudit> getQueue(
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return riskAuditService.getQueue(status, PageRequest.of(page, size));
    }

    @PostMapping("/evaluate")
    public ResponseEntity<PreOnboardingRiskAudit> evaluate(@Valid @RequestBody EvaluateRequest request) {
        return ResponseEntity.ok(riskAuditService.evaluate(request));
    }

    @PostMapping("/{applicationId}/decision")
    public ResponseEntity<DecisionResponse> decide(
            @PathVariable String applicationId,
            @Valid @RequestBody DecisionRequest request,
            @RequestHeader(value = "X-User-Id", defaultValue = "SYSTEM_CHECKER") String checkerUser) {
        return ResponseEntity.ok(riskAuditService.decide(applicationId, request, checkerUser));
    }
}
