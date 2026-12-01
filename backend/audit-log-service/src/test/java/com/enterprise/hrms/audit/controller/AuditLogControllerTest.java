package com.enterprise.hrms.audit.controller;

import com.enterprise.hrms.audit.entity.AuditLog;
import com.enterprise.hrms.audit.repository.AuditLogRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class AuditLogControllerTest {

    private AuditLogRepository repository;
    private AuditLogController controller;

    @BeforeEach
    void setUp() {
        repository = mock(AuditLogRepository.class);
        controller = new AuditLogController(repository);
    }

    @Test
    void recordEventAndGetLogsShouldWorkAcrossAllFilters() {
        when(repository.save(any(AuditLog.class))).thenAnswer(inv -> inv.getArgument(0));
        var req = new AuditLogController.AuditEventRequest(
                "USR-1004",
                "ROLE_RISK_AUDITOR",
                "employee-master-service",
                "PII_UNMASK",
                "EMPLOYEE",
                "EMP1001",
                "{\"field\":\"PAN\"}",
                "corr-123"
        );
        var created = controller.recordEvent(req);
        assertThat(created.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(created.getBody().getActorId()).isEqualTo("USR-1004");
        assertThat(created.getBody().getEntityId()).isEqualTo("EMP1001");

        AuditLog sample = created.getBody();
        when(repository.findByEntityIdOrderByCreatedAtDesc("EMP1001")).thenReturn(List.of(sample));
        when(repository.findByActorIdOrderByCreatedAtDesc("USR-1004")).thenReturn(List.of(sample));
        when(repository.findByServiceNameOrderByCreatedAtDesc("employee-master-service")).thenReturn(List.of(sample));
        when(repository.findAllByOrderByCreatedAtDesc()).thenReturn(List.of(sample));

        assertThat(controller.getLogs("EMP1001", null, null)).hasSize(1);
        assertThat(controller.getLogs(null, "USR-1004", null)).hasSize(1);
        assertThat(controller.getLogs(null, null, "employee-master-service")).hasSize(1);
        assertThat(controller.getLogs(null, null, null)).hasSize(1);
    }
}
