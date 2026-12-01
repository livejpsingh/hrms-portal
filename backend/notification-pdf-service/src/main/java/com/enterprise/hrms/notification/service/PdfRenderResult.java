package com.enterprise.hrms.notification.service;

/**
 * Result of rendering a PDF document with its SHA-256 hex checksum.
 */
public record PdfRenderResult(
        byte[] pdfBytes,
        String sha256Checksum,
        long sizeBytes,
        PdfTemplateType templateType
) {
}
