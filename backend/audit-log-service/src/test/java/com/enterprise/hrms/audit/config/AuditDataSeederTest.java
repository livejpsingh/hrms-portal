package com.enterprise.hrms.audit.config;

import com.enterprise.hrms.audit.entity.AuditLog;
import com.enterprise.hrms.audit.repository.AuditLogRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AuditDataSeederTest {
    @Test
    void createsDistinctEventsOnlyWhenAuditHistoryIsEmpty() {
        var logs = mock(AuditLogRepository.class);
        when(logs.count()).thenReturn(0L, 3L);
        var seeder = new AuditDataSeeder(logs);

        seeder.run(null);
        seeder.run(null);

        ArgumentCaptor<List<AuditLog>> saved = ArgumentCaptor.captor();
        verify(logs).saveAll(saved.capture());
        assertThat(saved.getValue()).extracting(AuditLog::getCorrelationId)
                .containsExactlyInAnyOrder("EVT-2026-9910", "EVT-2026-9911", "EVT-2026-9912");
    }
}
