package com.enterprise.hrms.audit.controller;

import com.enterprise.hrms.audit.entity.AuditLog;
import com.enterprise.hrms.audit.repository.AuditLogRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * REST controller for appending and querying immutable audit trail events.
 */
@RestController
@RequestMapping("/api/v1/audit")
public class AuditLogController {

    private final AuditLogRepository auditLogRepository;

    public AuditLogController(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    @PostMapping("/events")
    public ResponseEntity<AuditLog> recordEvent(@Valid @RequestBody AuditEventRequest request) {
        AuditLog entry = new AuditLog();
        entry.setActorId(request.actorId());
        entry.setActorRoles(request.actorRoles());
        entry.setServiceName(request.serviceName());
        entry.setAction(request.action());
        entry.setEntityType(request.entityType());
        entry.setEntityId(request.entityId());
        entry.setDiffJson(request.diffJson());
        entry.setCorrelationId(request.correlationId());

        AuditLog saved = auditLogRepository.save(entry);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @GetMapping("/logs")
    public List<AuditLog> getLogs(
            @RequestParam(required = false) String entityId,
            @RequestParam(required = false) String actorId,
            @RequestParam(required = false) String serviceName
    ) {
        if (StringUtils.hasText(entityId)) {
            return auditLogRepository.findByEntityIdOrderByCreatedAtDesc(entityId);
        }
        if (StringUtils.hasText(actorId)) {
            return auditLogRepository.findByActorIdOrderByCreatedAtDesc(actorId);
        }
        if (StringUtils.hasText(serviceName)) {
            return auditLogRepository.findByServiceNameOrderByCreatedAtDesc(serviceName);
        }
        return auditLogRepository.findAllByOrderByCreatedAtDesc();
    }

    public record AuditEventRequest(
            @NotBlank String actorId,
            String actorRoles,
            @NotBlank String serviceName,
            @NotBlank String action,
            @NotBlank String entityType,
            @NotBlank String entityId,
            String diffJson,
            String correlationId
    ) {
    }
}
