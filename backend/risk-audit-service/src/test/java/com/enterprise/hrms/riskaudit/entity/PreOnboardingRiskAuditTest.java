package com.enterprise.hrms.riskaudit.entity;

import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class PreOnboardingRiskAuditTest {

    @Test
    void shouldStoreAllFieldsAndInvokeLifecycleHooks() {
        PreOnboardingRiskAudit audit = new PreOnboardingRiskAudit();
        UUID id = UUID.randomUUID();
        audit.setId(id);
        audit.setApplicationId("APP-2026-002");
        audit.setCandidateName("Meera Krishnan");
        audit.setRequisitionId("REQ-JD-002");
        audit.setJdMatchScore(74);
        audit.setDuplicatePanFlag(true);
        audit.setCoolingOffFlag(false);
        audit.setRiskLevel("HIGH");
        audit.setBgvOverallStatus("AMBER");
        audit.setMakerUser("USR-1003");
        audit.setCheckerUser("USR-2001");
        audit.setAuditStatus("PENDING_CHECKER");
        audit.setJustification("Verified 6 years Angular experience");

        audit.onCreate();
        assertThat(audit.getCreatedAt()).isNotNull();
        assertThat(audit.getUpdatedAt()).isNotNull();

        audit.onUpdate();
        assertThat(audit.getId()).isEqualTo(id);
        assertThat(audit.getApplicationId()).isEqualTo("APP-2026-002");
        assertThat(audit.getCandidateName()).isEqualTo("Meera Krishnan");
        assertThat(audit.getRequisitionId()).isEqualTo("REQ-JD-002");
        assertThat(audit.getJdMatchScore()).isEqualTo(74);
        assertThat(audit.isDuplicatePanFlag()).isTrue();
        assertThat(audit.isCoolingOffFlag()).isFalse();
        assertThat(audit.getRiskLevel()).isEqualTo("HIGH");
        assertThat(audit.getBgvOverallStatus()).isEqualTo("AMBER");
        assertThat(audit.getMakerUser()).isEqualTo("USR-1003");
        assertThat(audit.getCheckerUser()).isEqualTo("USR-2001");
        assertThat(audit.getAuditStatus()).isEqualTo("PENDING_CHECKER");
        assertThat(audit.getJustification()).isEqualTo("Verified 6 years Angular experience");
    }
}
