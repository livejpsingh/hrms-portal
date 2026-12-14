package com.enterprise.hrms.riskaudit.config;

import com.enterprise.hrms.riskaudit.entity.PreOnboardingRiskAudit;
import com.enterprise.hrms.riskaudit.repository.PreOnboardingRiskAuditRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

class RiskAuditDataSeederTest {
    @Test
    void pendingReviewsHaveNoCheckerAndClearedReviewsHaveAnIndependentChecker() {
        var repository = mock(PreOnboardingRiskAuditRepository.class);
        new RiskAuditDataSeeder(repository).run();

        var saved = ArgumentCaptor.forClass(PreOnboardingRiskAudit.class);
        verify(repository, times(3)).save(saved.capture());
        assertThat(saved.getAllValues()).extracting(PreOnboardingRiskAudit::getAuditStatus)
                .containsExactlyInAnyOrder("CLEARED", "PENDING_CHECKER", "PENDING_CHECKER");
        assertThat(saved.getAllValues()).allSatisfy(review -> {
            assertThat(review.getMakerUser()).isNotBlank();
            if ("CLEARED".equals(review.getAuditStatus())) {
                assertThat(review.getCheckerUser()).isNotBlank().isNotEqualTo(review.getMakerUser());
            } else {
                assertThat(review.getCheckerUser()).isNull();
            }
        });
    }
}
