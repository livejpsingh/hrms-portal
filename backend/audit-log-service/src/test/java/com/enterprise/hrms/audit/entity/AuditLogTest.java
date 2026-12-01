package com.enterprise.hrms.audit.entity;

import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class AuditLogTest {

    @Test
    void shouldStoreFieldsAndInvokeLifecycleHook() {
        AuditLog log = new AuditLog();
        UUID id = UUID.randomUUID();
        log.setAuditId(id);
        log.setActorId("USR-1004");
        log.setActorRoles("ROLE_RISK_AUDITOR");
        log.setServiceName("employee-master-service");
        log.setAction("PII_UNMASK");
        log.setEntityType("EMPLOYEE");
        log.setEntityId("EMP1001");
        log.setDiffJson("{\"field\":\"PAN\"}");
        log.setCorrelationId("4bf92f3577b34da6a3ce929d0e0e4736");

        log.onCreate();
        assertThat(log.getCreatedAt()).isNotNull();

        Instant fixed = Instant.parse("2026-12-01T00:00:00Z");
        log.setCreatedAt(fixed);
        log.onCreate();

        assertThat(log.getAuditId()).isEqualTo(id);
        assertThat(log.getActorId()).isEqualTo("USR-1004");
        assertThat(log.getActorRoles()).isEqualTo("ROLE_RISK_AUDITOR");
        assertThat(log.getServiceName()).isEqualTo("employee-master-service");
        assertThat(log.getAction()).isEqualTo("PII_UNMASK");
        assertThat(log.getEntityType()).isEqualTo("EMPLOYEE");
        assertThat(log.getEntityId()).isEqualTo("EMP1001");
        assertThat(log.getDiffJson()).isEqualTo("{\"field\":\"PAN\"}");
        assertThat(log.getCorrelationId()).isEqualTo("4bf92f3577b34da6a3ce929d0e0e4736");
        assertThat(log.getCreatedAt()).isEqualTo(fixed);
    }
}
