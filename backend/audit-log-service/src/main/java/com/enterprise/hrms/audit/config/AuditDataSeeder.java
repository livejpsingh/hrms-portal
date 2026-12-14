package com.enterprise.hrms.audit.config;

import com.enterprise.hrms.audit.entity.AuditLog;
import com.enterprise.hrms.audit.repository.AuditLogRepository;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Idempotently seeds baseline compliance audit events into {@code hrms_audit_db.audit_logs}.
 */
@Component
public class AuditDataSeeder implements ApplicationRunner {

    private final AuditLogRepository auditLogRepository;

    public AuditDataSeeder(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (auditLogRepository.count() > 0) {
            return;
        }
        auditLogRepository.saveAll(List.of(
                event("USR-1004", "ROLE_RISK_AUDITOR", "risk-audit-service", "CHECKER_APPROVED_WITH_EXCEPTION",
                        "APPLICATION", "APP-2026-002", "{\"eventRef\":\"EVT-2026-9910\",\"decision\":\"APPROVED_WITH_EXCEPTION\"}", "EVT-2026-9910"),
                event("admin@hrms.local", "ROLE_SUPER_ADMIN", "employee-master-service", "BASELINE_AUDIT_CHECK",
                        "EMPLOYEE", "EMP-0001", "{\"eventRef\":\"EVT-2026-9911\",\"status\":\"COMPLIANT\"}", "EVT-2026-9911"),
                event("USR-1002", "ROLE_HR_OPS", "onboarding-docs-service", "LEGAL_PACKET_GENERATED",
                        "APPLICATION", "APP-2026-001", "{\"eventRef\":\"EVT-2026-9912\",\"docCount\":3}", "EVT-2026-9912")
        ));
    }

    private static AuditLog event(
            String actorId, String actorRoles, String serviceName, String action,
            String entityType, String entityId, String diffJson, String correlationId) {
        AuditLog log = new AuditLog();
        log.setActorId(actorId);
        log.setActorRoles(actorRoles);
        log.setServiceName(serviceName);
        log.setAction(action);
        log.setEntityType(entityType);
        log.setEntityId(entityId);
        log.setDiffJson(diffJson);
        log.setCorrelationId(correlationId);
        return log;
    }
}
