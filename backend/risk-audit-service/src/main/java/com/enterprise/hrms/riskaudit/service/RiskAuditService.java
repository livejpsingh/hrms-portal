package com.enterprise.hrms.riskaudit.service;

import com.enterprise.hrms.riskaudit.entity.PreOnboardingRiskAudit;
import com.enterprise.hrms.riskaudit.repository.PreOnboardingRiskAuditRepository;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * Service implementing pre-onboarding JD compliance evaluation, conflict flag checks,
 * and Maker-Checker governance rules.
 */
@Service
public class RiskAuditService {

    public static final int AUTO_CLEAR_SCORE_THRESHOLD = 80;

    private final PreOnboardingRiskAuditRepository repository;

    public RiskAuditService(PreOnboardingRiskAuditRepository repository) {
        this.repository = repository;
    }

    /**
     * Retrieves paginated risk audit queue items, optionally filtered by {@code auditStatus}.
     */
    @Transactional(readOnly = true)
    public Page<PreOnboardingRiskAudit> getQueue(String status, Pageable pageable) {
        if (status != null && !status.isBlank()) {
            return repository.findByAuditStatus(status, pageable);
        }
        return repository.findAll(pageable);
    }

    /**
     * Evaluates JD match score and conflict flags (duplicate PAN / cooling-off period).
     * Auto-clears when {@code jdMatchScore >= 80} and no flags are raised; otherwise routes to {@code PENDING_CHECKER}.
     */
    @Transactional
    public PreOnboardingRiskAudit evaluate(EvaluateRequest request) {
        PreOnboardingRiskAudit audit = repository.findByApplicationId(request.applicationId())
                .orElseGet(PreOnboardingRiskAudit::new);

        audit.setApplicationId(request.applicationId());
        audit.setCandidateName(request.candidateName());
        audit.setRequisitionId(request.requisitionId());
        audit.setJdMatchScore(request.jdMatchScore());
        audit.setDuplicatePanFlag(request.duplicatePanFlag());
        audit.setCoolingOffFlag(request.coolingOffFlag());
        audit.setMakerUser(request.makerUser());
        audit.setJustification(request.justification());

        String bgvStatus = (request.bgvOverallStatus() == null || request.bgvOverallStatus().isBlank())
                ? "GREEN"
                : request.bgvOverallStatus();
        audit.setBgvOverallStatus(bgvStatus);

        boolean hasConflictFlags = request.duplicatePanFlag() || request.coolingOffFlag();
        boolean autoCleared = request.jdMatchScore() >= AUTO_CLEAR_SCORE_THRESHOLD && !hasConflictFlags;

        if (autoCleared) {
            audit.setRiskLevel("LOW");
            audit.setAuditStatus("CLEARED");
        } else {
            audit.setRiskLevel(hasConflictFlags ? "HIGH" : "MEDIUM");
            audit.setAuditStatus("PENDING_CHECKER");
        }

        return repository.save(audit);
    }

    /**
     * Records a Checker decision for a pre-onboarding risk audit, enforcing Maker != Checker.
     */
    @Transactional
    public DecisionResponse decide(String applicationId, DecisionRequest request, String checkerUser) {
        PreOnboardingRiskAudit audit = repository.findByApplicationId(applicationId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Risk audit not found for application: " + applicationId));

        if (audit.getMakerUser() != null && audit.getMakerUser().equalsIgnoreCase(checkerUser)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Maker and Checker must be different users");
        }

        audit.setCheckerUser(checkerUser);
        audit.setAuditStatus(request.decision());
        audit.setJustification(request.justification());
        repository.save(audit);

        String eventPublished = ("APPROVED_WITH_EXCEPTION".equals(request.decision())
                || "CLEARED".equals(request.decision()))
                ? "onboarding.risk.cleared"
                : "onboarding.risk.rejected";

        return new DecisionResponse(audit.getApplicationId(), audit.getAuditStatus(), eventPublished);
    }

    public record EvaluateRequest(
            @NotBlank String applicationId,
            @NotBlank String candidateName,
            @NotBlank String requisitionId,
            @Min(0) @Max(100) int jdMatchScore,
            boolean duplicatePanFlag,
            boolean coolingOffFlag,
            String bgvOverallStatus,
            String makerUser,
            String justification
    ) {
    }

    public record DecisionRequest(
            @NotBlank String decision,
            @NotBlank String justification,
            String actionType
    ) {
    }

    public record DecisionResponse(
            String applicationId,
            String auditStatus,
            String eventPublished
    ) {
    }
}
