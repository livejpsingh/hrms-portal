package com.enterprise.hrms.onboardingdocs.config;

import com.enterprise.hrms.onboardingdocs.entity.LegalDocument;
import com.enterprise.hrms.onboardingdocs.repository.LegalDocumentRepository;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;

/**
 * Idempotently seeds baseline WORM-locked onboarding legal documents for E2E verification.
 */
@Component
public class OnboardingDataSeeder implements ApplicationRunner {

    private final LegalDocumentRepository repository;

    public OnboardingDataSeeder(LegalDocumentRepository repository) {
        this.repository = repository;
    }

    @Override
    public void run(ApplicationArguments args) {
        seedDocument("DOC-OFF-88", "APP-2026-001", "EMP-3088", "OFFER_LETTER", "SIGNED");
        seedDocument("DOC-APT-88", "APP-2026-001", "EMP-3088", "APPOINTMENT_LETTER", "INITIATED");
        seedDocument("DOC-NDA-88", "APP-2026-001", "EMP-3088", "NDA", "INITIATED");
    }

    private void seedDocument(
            String docId,
            String applicationId,
            String employeeId,
            String docType,
            String esignStatus
    ) {
        if (repository.findByDocId(docId).isPresent()) {
            return;
        }
        byte[] pdfBytes = ("%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\n"
                + "% HRMS WORM Document: " + docId + " | " + applicationId + " | " + docType + "\n"
                + "%%EOF\n").getBytes(StandardCharsets.UTF_8);

        LegalDocument doc = new LegalDocument();
        doc.setDocId(docId);
        doc.setApplicationId(applicationId);
        doc.setEmployeeId(employeeId);
        doc.setDocType(docType);
        doc.setTemplateVersion("v1.0");
        doc.setEsignStatus(esignStatus);
        doc.setWormLocked(true);
        doc.setMinioObjectKey("worm/" + applicationId + "/" + docId + ".pdf");
        doc.setSha256Checksum(sha256Hex(pdfBytes));
        repository.save(doc);
    }

    private static String sha256Hex(byte[] content) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(content));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 unavailable", ex);
        }
    }
}
