package com.enterprise.hrms.riskaudit.service;

import com.enterprise.hrms.riskaudit.entity.PreOnboardingRiskAudit;
import com.enterprise.hrms.riskaudit.repository.PreOnboardingRiskAuditRepository;
import com.enterprise.hrms.riskaudit.service.RiskAuditService.DecisionRequest;
import com.enterprise.hrms.riskaudit.service.RiskAuditService.EvaluateRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class RiskAuditServiceTest {

    private PreOnboardingRiskAuditRepository repository;
    private RiskAuditService service;

    @BeforeEach
    void setUp() {
        repository = mock(PreOnboardingRiskAuditRepository.class);
        service = new RiskAuditService(repository);
    }

    @Test
    void getQueueShouldFilterByStatusOrReturnAll() {
        var pageable = PageRequest.of(0, 20);
        PreOnboardingRiskAudit item = new PreOnboardingRiskAudit();
        item.setApplicationId("APP-2026-002");

        when(repository.findByAuditStatus("PENDING_CHECKER", pageable))
                .thenReturn(new PageImpl<>(List.of(item)));
        when(repository.findAll(pageable))
                .thenReturn(new PageImpl<>(List.of(item)));

        assertThat(service.getQueue("PENDING_CHECKER", pageable).getTotalElements()).isEqualTo(1);
        assertThat(service.getQueue(null, pageable).getTotalElements()).isEqualTo(1);
        assertThat(service.getQueue("  ", pageable).getTotalElements()).isEqualTo(1);
    }

    @Test
    void evaluateShouldAutoClearWhenScoreAboveThresholdAndNoFlags() {
        when(repository.findByApplicationId("APP-1")).thenReturn(Optional.empty());
        when(repository.save(any(PreOnboardingRiskAudit.class))).thenAnswer(inv -> inv.getArgument(0));

        var req = new EvaluateRequest("APP-1", "Arjun Mehta", "REQ-1", 85, false, false, null, "USR-1", "Clean");
        PreOnboardingRiskAudit result = service.evaluate(req);

        assertThat(result.getAuditStatus()).isEqualTo("CLEARED");
        assertThat(result.getRiskLevel()).isEqualTo("LOW");
        assertThat(result.getBgvOverallStatus()).isEqualTo("GREEN");
    }

    @Test
    void evaluateShouldRouteToPendingCheckerForLowScoreOrFlags() {
        when(repository.findByApplicationId(any())).thenReturn(Optional.empty());
        when(repository.save(any(PreOnboardingRiskAudit.class))).thenAnswer(inv -> inv.getArgument(0));

        var lowScoreReq = new EvaluateRequest("APP-2", "Meera", "REQ-2", 74, false, false, " ", "USR-1", "Gap");
        PreOnboardingRiskAudit medium = service.evaluate(lowScoreReq);
        assertThat(medium.getAuditStatus()).isEqualTo("PENDING_CHECKER");
        assertThat(medium.getRiskLevel()).isEqualTo("MEDIUM");
        assertThat(medium.getBgvOverallStatus()).isEqualTo("GREEN");

        var dupPanReq = new EvaluateRequest("APP-3", "Ravi", "REQ-3", 92, true, false, "AMBER", "USR-1", "Dup PAN");
        PreOnboardingRiskAudit highPan = service.evaluate(dupPanReq);
        assertThat(highPan.getAuditStatus()).isEqualTo("PENDING_CHECKER");
        assertThat(highPan.getRiskLevel()).isEqualTo("HIGH");
        assertThat(highPan.getBgvOverallStatus()).isEqualTo("AMBER");

        var coolingOffReq = new EvaluateRequest("APP-4", "Kiran", "REQ-4", 90, false, true, "RED", "USR-1", "Cooling");
        PreOnboardingRiskAudit highCool = service.evaluate(coolingOffReq);
        assertThat(highCool.getAuditStatus()).isEqualTo("PENDING_CHECKER");
        assertThat(highCool.getRiskLevel()).isEqualTo("HIGH");
    }

    @Test
    void decideShouldEnforceMakerNotEqualCheckerAndPublishCorrectEvent() {
        PreOnboardingRiskAudit audit = new PreOnboardingRiskAudit();
        audit.setApplicationId("APP-2026-002");
        audit.setMakerUser("USR-1003");
        audit.setAuditStatus("PENDING_CHECKER");

        when(repository.findByApplicationId("MISSING")).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.decide("MISSING", new DecisionRequest("CLEARED", "ok", "CHECKER"), "USR-2001"))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(e -> ((ResponseStatusException) e).getStatusCode())
                .isEqualTo(HttpStatus.NOT_FOUND);

        when(repository.findByApplicationId("APP-2026-002")).thenReturn(Optional.of(audit));
        when(repository.save(any(PreOnboardingRiskAudit.class))).thenAnswer(inv -> inv.getArgument(0));

        assertThatThrownBy(() -> service.decide("APP-2026-002",
                new DecisionRequest("APPROVED_WITH_EXCEPTION", "self-approve", "CHECKER"), "usr-1003"))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(e -> ((ResponseStatusException) e).getStatusCode())
                .isEqualTo(HttpStatus.FORBIDDEN);

        var approved = service.decide("APP-2026-002",
                new DecisionRequest("APPROVED_WITH_EXCEPTION", "Verified", "CHECKER"), "USR-2001");
        assertThat(approved.auditStatus()).isEqualTo("APPROVED_WITH_EXCEPTION");
        assertThat(approved.eventPublished()).isEqualTo("onboarding.risk.cleared");

        var cleared = service.decide("APP-2026-002",
                new DecisionRequest("CLEARED", "Cleared", "CHECKER"), "USR-2001");
        assertThat(cleared.eventPublished()).isEqualTo("onboarding.risk.cleared");

        audit.setMakerUser(null);
        var rejected = service.decide("APP-2026-002",
                new DecisionRequest("REJECTED", "High risk", "CHECKER"), "USR-2001");
        assertThat(rejected.auditStatus()).isEqualTo("REJECTED");
        assertThat(rejected.eventPublished()).isEqualTo("onboarding.risk.rejected");
    }
}
