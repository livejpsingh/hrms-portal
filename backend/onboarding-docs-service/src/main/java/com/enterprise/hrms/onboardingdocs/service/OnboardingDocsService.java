package com.enterprise.hrms.onboardingdocs.service;

import com.enterprise.hrms.onboardingdocs.entity.LegalDocument;
import com.enterprise.hrms.onboardingdocs.repository.LegalDocumentRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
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
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Service handling legal onboarding document generation, SHA-256 WORM checksums, and binary PDF retrieval.
 */
@Service
public class OnboardingDocsService {

    private static final Logger log = LoggerFactory.getLogger(OnboardingDocsService.class);
    private static final HttpClient HTTP_CLIENT = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(2))
            .build();
    private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();

    private final LegalDocumentRepository repository;

    @Value("${hrms.audit-log.url:}")
    private String auditLogServiceUrl = "";

    public OnboardingDocsService(LegalDocumentRepository repository) {
        this.repository = repository;
    }

    @Transactional
    public GenerateDocsResponse generateDocuments(GenerateDocsRequest request) {
        String batchId = "ONB-BATCH-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        String esignStatus = request.triggerEsign() ? "INITIATED" : "NOT_REQUIRED";

        List<LegalDocument> docs = request.docTypes().stream().map(docType -> {
            String docId = "DOC-" + docType + "-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();
            byte[] pdfBytes = buildPdfBytes(docId, request.applicationId(), docType);
            String sha256 = sha256Hex(pdfBytes, "SHA-256");

            LegalDocument doc = new LegalDocument();
            doc.setDocId(docId);
            doc.setApplicationId(request.applicationId());
            doc.setEmployeeId(request.employeeId());
            doc.setDocType(docType);
            doc.setTemplateVersion("v1.0");
            doc.setEsignStatus(esignStatus);
            doc.setWormLocked(true);
            doc.setMinioObjectKey("worm/" + request.applicationId() + "/" + docId + ".pdf");
            doc.setSha256Checksum(sha256);
            return doc;
        }).toList();

        List<LegalDocument> saved = repository.saveAll(docs);
        emitAuditEvent(batchId, request, saved);
        return new GenerateDocsResponse(batchId, "GENERATING_PDF_AND_ESIGN", saved);
    }

    @Transactional(readOnly = true)
    public List<LegalDocument> getAllDocuments() {
        return repository.findAllByOrderByCreatedAtDesc();
    }

    @Transactional(readOnly = true)
    public List<LegalDocument> getDocumentsByApplicationId(String applicationId) {
        return repository.findByApplicationId(applicationId);
    }

    @Transactional(readOnly = true)
    public DownloadedDocument downloadDocument(String docId) {
        LegalDocument doc = repository.findByDocId(docId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Legal document not found: " + docId));
        byte[] content = buildPdfBytes(doc.getDocId(), doc.getApplicationId(), doc.getDocType());
        return new DownloadedDocument(content, doc.getSha256Checksum(), doc.getDocId() + ".pdf");
    }

    static byte[] buildPdfBytes(String docId, String applicationId, String docType) {
        String pdf = "%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\n"
                + "% HRMS WORM Document: " + docId + " | " + applicationId + " | " + docType + "\n"
                + "%%EOF\n";
        return pdf.getBytes(StandardCharsets.UTF_8);
    }

    static String sha256Hex(byte[] content, String algorithm) {
        try {
            MessageDigest digest = MessageDigest.getInstance(algorithm);
            return HexFormat.of().formatHex(digest.digest(content));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("Unsupported digest algorithm: " + algorithm, ex);
        }
    }

    private void emitAuditEvent(String batchId, GenerateDocsRequest request, List<LegalDocument> saved) {
        if (auditLogServiceUrl == null || auditLogServiceUrl.isBlank()) {
            return;
        }
        try {
            HttpServletRequest httpRequest = currentRequest();
            String actorId = headerOrDefault(httpRequest, "X-User-Id", "SYSTEM_HR_OPS");
            String actorRoles = headerOrDefault(httpRequest, "X-User-Roles", "ROLE_HR_OPS");
            String correlationId = headerOrDefault(httpRequest, "X-Request-Id",
                    headerOrDefault(httpRequest, "traceparent", batchId));

            Map<String, Object> diff = new LinkedHashMap<>();
            diff.put("batchId", batchId);
            diff.put("employeeId", request.employeeId());
            diff.put("docTypes", request.docTypes());
            diff.put("triggerEsign", request.triggerEsign());
            diff.put("docIds", saved.stream().map(LegalDocument::getDocId).toList());

            Map<String, Object> payload = new LinkedHashMap<>();
            payload.put("actorId", truncate(actorId, 64));
            payload.put("actorRoles", truncate(actorRoles, 256));
            payload.put("serviceName", "onboarding-docs-service");
            payload.put("action", "ONBOARDING_DOCS_GENERATED");
            payload.put("entityType", "ONBOARDING_PACKET");
            payload.put("entityId", truncate(request.applicationId(), 64));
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
                log.warn("Audit log emission returned status {} for {}", resp.statusCode(), request.applicationId());
            }
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            log.warn("Interrupted while emitting onboarding docs audit event for {}: {}",
                    request.applicationId(), ex.getMessage());
        } catch (Exception ex) {
            log.warn("Non-fatal failure emitting onboarding docs audit event for {}: {}",
                    request.applicationId(), ex.getMessage());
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

    private static String truncate(String value, int maxLen) {
        if (value == null) {
            return null;
        }
        return value.length() <= maxLen ? value : value.substring(0, maxLen);
    }

    public record GenerateDocsRequest(
            @NotBlank String applicationId,
            String employeeId,
            @NotEmpty List<String> docTypes,
            boolean triggerEsign
    ) {
    }

    public record GenerateDocsResponse(
            String batchId,
            String status,
            List<LegalDocument> documents
    ) {
    }

    public record DownloadedDocument(
            byte[] content,
            String sha256Checksum,
            String filename
    ) {
        @Override
        public boolean equals(Object o) {
            if (this == o) {
                return true;
            }
            if (!(o instanceof DownloadedDocument that)) {
                return false;
            }
            return java.util.Arrays.equals(content, that.content)
                    && java.util.Objects.equals(sha256Checksum, that.sha256Checksum)
                    && java.util.Objects.equals(filename, that.filename);
        }

        @Override
        public int hashCode() {
            int result = java.util.Objects.hash(sha256Checksum, filename);
            result = 31 * result + java.util.Arrays.hashCode(content);
            return result;
        }

        @Override
        public String toString() {
            return "DownloadedDocument[contentLength=" + (content == null ? 0 : content.length)
                    + ", sha256Checksum=" + sha256Checksum
                    + ", filename=" + filename + "]";
        }
    }
}
