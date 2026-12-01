package com.enterprise.hrms.notification.dto;

/**
 * Response payload returned after rendering a PDF document.
 */
public record RenderPdfResponse(
        String docId,
        String sha256Checksum,
        long sizeBytes,
        String s3ObjectKey
) {
}
