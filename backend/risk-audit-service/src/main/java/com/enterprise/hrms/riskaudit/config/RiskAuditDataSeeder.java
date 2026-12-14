package com.enterprise.hrms.riskaudit.config;

import com.enterprise.hrms.riskaudit.entity.PreOnboardingRiskAudit;
import com.enterprise.hrms.riskaudit.repository.PreOnboardingRiskAuditRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

/**
 * Idempotently seeds baseline pre-onboarding risk audit queue records for E2E verification.
 */
@Component
public class RiskAuditDataSeeder implements CommandLineRunner {

    private final PreOnboardingRiskAuditRepository repository;

    public RiskAuditDataSeeder(PreOnboardingRiskAuditRepository repository) {
        this.repository = repository;
    }

    @Override
    public void run(String... args) {
        seedAudit(
                "APP-2026-001",
                "Aarav Sharma",
                "REQ-JD-001",
                92,
                false,
                false,
                "LOW",
                "GREEN",
                "USR-1003",
                "USR-2001",
                "CLEARED",
                "Auto-cleared: 92% JD match score, no conflict flags, BGV GREEN."
        );
        seedAudit(
                "APP-2026-002",
                "Meera Krishnan",
                "REQ-JD-002",
                74,
                false,
                false,
                "MEDIUM",
                "AMBER",
                "USR-1003",
                null,
                "PENDING_CHECKER",
                "JD match below 80% threshold; awaiting 4-Eyes Checker verification."
        );
        seedAudit(
                "APP-2026-005",
                "Rohan Deshmukh",
                "REQ-JD-001",
                58,
                true,
                false,
                "HIGH",
                "RED",
                "USR-1003",
                null,
                "PENDING_CHECKER",
                "Duplicate PAN flag raised; awaiting Risk Auditor review."
        );
    }

    private void seedAudit(
            String applicationId,
            String candidateName,
            String requisitionId,
            int jdMatchScore,
            boolean duplicatePanFlag,
            boolean coolingOffFlag,
            String riskLevel,
            String bgvOverallStatus,
            String makerUser,
            String checkerUser,
            String auditStatus,
            String justification
    ) {
        if (repository.findByApplicationId(applicationId).isEmpty()) {
            PreOnboardingRiskAudit audit = new PreOnboardingRiskAudit();
            audit.setApplicationId(applicationId);
            audit.setCandidateName(candidateName);
            audit.setRequisitionId(requisitionId);
            audit.setJdMatchScore(jdMatchScore);
            audit.setDuplicatePanFlag(duplicatePanFlag);
            audit.setCoolingOffFlag(coolingOffFlag);
            audit.setRiskLevel(riskLevel);
            audit.setBgvOverallStatus(bgvOverallStatus);
            audit.setMakerUser(makerUser);
            audit.setCheckerUser(checkerUser);
            audit.setAuditStatus(auditStatus);
            audit.setJustification(justification);
            repository.save(audit);
        }
    }
}
