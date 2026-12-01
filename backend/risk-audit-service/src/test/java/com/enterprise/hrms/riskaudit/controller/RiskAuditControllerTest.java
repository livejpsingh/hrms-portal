package com.enterprise.hrms.riskaudit.controller;

import com.enterprise.hrms.riskaudit.entity.PreOnboardingRiskAudit;
import com.enterprise.hrms.riskaudit.service.RiskAuditService;
import com.enterprise.hrms.riskaudit.service.RiskAuditService.DecisionRequest;
import com.enterprise.hrms.riskaudit.service.RiskAuditService.DecisionResponse;
import com.enterprise.hrms.riskaudit.service.RiskAuditService.EvaluateRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class RiskAuditControllerTest {

    private RiskAuditService service;
    private RiskAuditController controller;

    @BeforeEach
    void setUp() {
        service = mock(RiskAuditService.class);
        controller = new RiskAuditController(service);
    }

    @Test
    void endpointsShouldDelegateToService() {
        PreOnboardingRiskAudit audit = new PreOnboardingRiskAudit();
        audit.setApplicationId("APP-2026-002");
        audit.setAuditStatus("PENDING_CHECKER");

        when(service.getQueue("PENDING_CHECKER", PageRequest.of(0, 20)))
                .thenReturn(new PageImpl<>(List.of(audit)));
        var queue = controller.getQueue("PENDING_CHECKER", 0, 20);
        assertThat(queue.getContent()).hasSize(1);

        var evalReq = new EvaluateRequest("APP-2026-002", "Meera", "REQ-2", 74, false, false, "AMBER", "USR-1", "Gap");
        when(service.evaluate(evalReq)).thenReturn(audit);
        var evalResp = controller.evaluate(evalReq);
        assertThat(evalResp.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(evalResp.getBody().getApplicationId()).isEqualTo("APP-2026-002");

        var decReq = new DecisionRequest("APPROVED_WITH_EXCEPTION", "Verified", "CHECKER");
        var decRespBody = new DecisionResponse("APP-2026-002", "APPROVED_WITH_EXCEPTION", "onboarding.risk.cleared");
        when(service.decide(eq("APP-2026-002"), eq(decReq), eq("USR-2001"))).thenReturn(decRespBody);
        var decResp = controller.decide("APP-2026-002", decReq, "USR-2001");
        assertThat(decResp.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(decResp.getBody().eventPublished()).isEqualTo("onboarding.risk.cleared");
    }
}
