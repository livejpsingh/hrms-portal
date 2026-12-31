package com.enterprise.hrms.riskaudit.service;

import com.enterprise.hrms.riskaudit.entity.PreOnboardingRiskAudit;
import com.enterprise.hrms.riskaudit.repository.PreOnboardingRiskAuditRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.request.RequestAttributes;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

/**
 * Service implementing pre-onboarding JD compliance evaluation, conflict flag checks,
 * and Maker-Checker governance rules.
 */
@Service
public class RiskAuditService {

    public static final int AUTO_CLEAR_SCORE_THRESHOLD = 80;
    private static final Logger log = LoggerFactory.getLogger(RiskAuditService.class);
    private static final HttpClient HTTP_CLIENT = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(2))
            .build();
    private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();

    private final PreOnboardingRiskAuditRepository repository;

    @Value("${hrms.audit-log.url:}")
    private String auditLogServiceUrl = "";

    public RiskAuditService(PreOnboardingRiskAuditRepository repository) {
        this.repository = repository;
    }

    /**
     * Retrieves paginated risk audit queue items, optionally filtered by {@code auditStatus}.
     */
    @Transactional(readOnly = true)
    public Page<PreOnboardingRiskAudit> getQueue(String status, Pageable pageable) {
        if (status != null && !status.isBlank()) {
            return repository.findByAuditStatus(status, pageable);
        }
        return repository.findAll(pageable);
    }

    /**
     * Evaluates JD match score and conflict flags (duplicate PAN / cooling-off period).
     * Auto-clears when {@code jdMatchScore >= 80} and no flags are raised; otherwise routes to {@code PENDING_CHECKER}.
     */
    @Transactional
    public PreOnboardingRiskAudit evaluate(EvaluateRequest request) {
        PreOnboardingRiskAudit audit = repository.findByApplicationId(request.applicationId())
                .orElseGet(PreOnboardingRiskAudit::new);

        audit.setApplicationId(request.applicationId());
        audit.setCandidateName(request.candidateName());
        audit.setRequisitionId(request.requisitionId());
        audit.setJdMatchScore(request.jdMatchScore());
        audit.setDuplicatePanFlag(request.duplicatePanFlag());
        audit.setCoolingOffFlag(request.coolingOffFlag());
        audit.setMakerUser(request.makerUser());
        audit.setJustification(request.justification());

        String bgvStatus = (request.bgvOverallStatus() == null || request.bgvOverallStatus().isBlank())
                ? "GREEN"
                : request.bgvOverallStatus();
        audit.setBgvOverallStatus(bgvStatus);

        boolean hasConflictFlags = request.duplicatePanFlag() || request.coolingOffFlag();
        boolean autoCleared = request.jdMatchScore() >= AUTO_CLEAR_SCORE_THRESHOLD && !hasConflictFlags;

        if (autoCleared) {
            audit.setRiskLevel("LOW");
            audit.setAuditStatus("CLEARED");
        } else {
            audit.setRiskLevel(hasConflictFlags ? "HIGH" : "MEDIUM");
            audit.setAuditStatus("PENDING_CHECKER");
        }

        return repository.save(audit);
    }

    /**
     * Records a Checker decision for a pre-onboarding risk audit, enforcing Maker != Checker.
     */
    @Transactional
    public DecisionResponse decide(String applicationId, DecisionRequest request, String checkerUser) {
        PreOnboardingRiskAudit audit = repository.findByApplicationId(applicationId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Risk audit not found for application: " + applicationId));

        if (audit.getMakerUser() != null && audit.getMakerUser().equalsIgnoreCase(checkerUser)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Maker and Checker must be different users");
        }

        audit.setCheckerUser(checkerUser);
        audit.setAuditStatus(request.decision());
        audit.setJustification(request.justification());
        repository.save(audit);

        String eventPublished = ("APPROVED".equalsIgnoreCase(request.decision())
                || "APPROVED_WITH_EXCEPTION".equalsIgnoreCase(request.decision())
                || "CLEARED".equalsIgnoreCase(request.decision()))
                ? "onboarding.risk.cleared"
                : "onboarding.risk.rejected";

        emitAuditEvent(audit, request, checkerUser, eventPublished);

        return new DecisionResponse(audit.getApplicationId(), audit.getAuditStatus(), eventPublished);
    }

    private void emitAuditEvent(
            PreOnboardingRiskAudit audit,
            DecisionRequest request,
            String checkerUser,
            String eventPublished
    ) {
        if (auditLogServiceUrl == null || auditLogServiceUrl.isBlank()) {
            return;
        }
        try {
            HttpServletRequest httpRequest = currentRequest();
            String actorRoles = headerOrDefault(httpRequest, "X-User-Roles", "ROLE_RISK_AUDITOR");
            String correlationId = headerOrDefault(httpRequest, "X-Request-Id",
                    headerOrDefault(httpRequest, "traceparent", "risk-" + UUID.randomUUID().toString().substring(0, 8)));

            Map<String, Object> diff = new LinkedHashMap<>();
            diff.put("decision", request.decision());
            diff.put("justification", request.justification());
            diff.put("riskLevel", audit.getRiskLevel());
            diff.put("eventPublished", eventPublished);

            Map<String, Object> payload = new LinkedHashMap<>();
            payload.put("actorId", truncate(nonBlank(checkerUser, "SYSTEM_CHECKER"), 64));
            payload.put("actorRoles", truncate(actorRoles, 256));
            payload.put("serviceName", "risk-audit-service");
            payload.put("action", truncate("RISK_DECISION_" + nonBlank(request.decision(), "UPDATED"), 64));
            payload.put("entityType", "PRE_ONBOARDING_RISK_AUDIT");
            payload.put("entityId", truncate(audit.getApplicationId(), 64));
            payload.put("diffJson", OBJECT_MAPPER.writeValueAsString(diff));
            payload.put("correlationId", truncate(correlationId, 64));

            String endpoint = stripTrailingSlashes(auditLogServiceUrl) + "/api/v1/audit/events";
            HttpRequest httpReq = HttpRequest.newBuilder()
                    .uri(URI.create(endpoint))
                    .timeout(Duration.ofSeconds(2))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(OBJECT_MAPPER.writeValueAsString(payload)))
                    .build();
            HttpResponse<Void> resp = HTTP_CLIENT.send(httpReq, HttpResponse.BodyHandlers.discarding());
            if (resp.statusCode() >= 400) {
                log.warn("Audit log emission returned status {} for {}", resp.statusCode(), audit.getApplicationId());
            }
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            log.warn("Interrupted while emitting risk audit event for {}: {}", audit.getApplicationId(), ex.getMessage());
        } catch (Exception ex) {
            log.warn("Non-fatal failure emitting risk audit event for {}: {}", audit.getApplicationId(), ex.getMessage());
        }
    }

    private static String stripTrailingSlashes(String value) {
        int end = value.length();
        while (end > 0 && value.charAt(end - 1) == '/') {
            end--;
        }
        return value.substring(0, end);
    }

    private static HttpServletRequest currentRequest() {
        RequestAttributes attrs = RequestContextHolder.getRequestAttributes();
        if (attrs instanceof ServletRequestAttributes servletAttrs) {
            return servletAttrs.getRequest();
        }
        return null;
    }

    private static String headerOrDefault(HttpServletRequest req, String name, String fallback) {
        if (req == null) {
            return fallback;
        }
        String value = req.getHeader(name);
        return (value == null || value.isBlank()) ? fallback : value.trim();
    }

    private static String nonBlank(String value, String fallback) {
        return (value == null || value.isBlank()) ? fallback : value.trim();
    }

    private static String truncate(String value, int maxLen) {
        if (value == null) {
            return null;
        }
        return value.length() <= maxLen ? value : value.substring(0, maxLen);
    }

    public record EvaluateRequest(
            @NotBlank String applicationId,
            @NotBlank String candidateName,
            @NotBlank String requisitionId,
            @Min(0) @Max(100) int jdMatchScore,
            boolean duplicatePanFlag,
            boolean coolingOffFlag,
            String bgvOverallStatus,
            String makerUser,
            String justification
    ) {
    }

    public record DecisionRequest(
            @NotBlank String decision,
            @NotBlank String justification,
            String actionType
    ) {
    }

    public record DecisionResponse(
            String applicationId,
            String auditStatus,
            String eventPublished
    ) {
    }
}
