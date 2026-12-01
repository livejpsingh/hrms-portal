package com.enterprise.hrms.onboardingdocs.service;

import com.enterprise.hrms.onboardingdocs.entity.LegalDocument;
import com.enterprise.hrms.onboardingdocs.repository.LegalDocumentRepository;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;

/**
 * Service handling legal onboarding document generation, SHA-256 WORM checksums, and binary PDF retrieval.
 */
@Service
public class OnboardingDocsService {

    private final LegalDocumentRepository repository;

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
        return new GenerateDocsResponse(batchId, "GENERATING_PDF_AND_ESIGN", saved);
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
    }
}
