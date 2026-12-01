package com.enterprise.hrms.audit.repository;

import com.enterprise.hrms.audit.entity.AuditLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

/**
 * Append-only Spring Data JPA repository for {@link AuditLog}.
 */
public interface AuditLogRepository extends JpaRepository<AuditLog, UUID> {

    List<AuditLog> findByEntityIdOrderByCreatedAtDesc(String entityId);

    List<AuditLog> findByActorIdOrderByCreatedAtDesc(String actorId);

    List<AuditLog> findByServiceNameOrderByCreatedAtDesc(String serviceName);

    List<AuditLog> findAllByOrderByCreatedAtDesc();
}
