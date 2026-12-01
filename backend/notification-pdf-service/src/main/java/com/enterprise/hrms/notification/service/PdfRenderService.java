package com.enterprise.hrms.notification.service;

import com.lowagie.text.Document;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.Paragraph;
import com.lowagie.text.pdf.PdfWriter;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Map;

/**
 * Renders valid PDF documents using OpenPDF and computes SHA-256 hex checksums.
 */
@Service
public class PdfRenderService {

    private final String digestAlgorithm;

    @Autowired
    public PdfRenderService() {
        this("SHA-256");
    }

    PdfRenderService(String digestAlgorithm) {
        this.digestAlgorithm = digestAlgorithm;
    }

    /**
     * Renders a PDF document for the given template type and returns the bytes and SHA-256 checksum.
     */
    public PdfRenderResult renderPdf(PdfTemplateType templateType, String recipientName, Map<String, String> variables) {
        ByteArrayOutputStream outputStream = new ByteArrayOutputStream();
        Document document = new Document();
        PdfWriter.getInstance(document, outputStream);
        document.open();

        Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 18);
        Font bodyFont = FontFactory.getFont(FontFactory.HELVETICA, 12);

        document.add(new Paragraph("Enterprise HRMS Portal — Official Document", bodyFont));
        document.add(new Paragraph(templateType.getTitle(), titleFont));
        document.add(new Paragraph("Recipient: " + recipientName, bodyFont));
        document.add(new Paragraph("Generated At: " + Instant.now(), bodyFont));
        document.add(new Paragraph(" "));
        document.add(new Paragraph(templateType.getBodySummary(), bodyFont));

        if (variables != null && !variables.isEmpty()) {
            document.add(new Paragraph(" "));
            for (Map.Entry<String, String> entry : variables.entrySet()) {
                document.add(new Paragraph(entry.getKey() + ": " + entry.getValue(), bodyFont));
            }
        }

        document.close();
        byte[] pdfBytes = outputStream.toByteArray();
        String checksum = computeChecksum(pdfBytes);
        return new PdfRenderResult(pdfBytes, checksum, pdfBytes.length, templateType);
    }

    private String computeChecksum(byte[] content) {
        try {
            MessageDigest digest = MessageDigest.getInstance(digestAlgorithm);
            return HexFormat.of().formatHex(digest.digest(content));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("Unsupported digest algorithm: " + digestAlgorithm, ex);
        }
    }
}
