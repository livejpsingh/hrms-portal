package com.enterprise.hrms.notification.service;

import java.util.Arrays;
import java.util.Objects;

/**
 * Result of rendering a PDF document with its SHA-256 hex checksum.
 */
public record PdfRenderResult(
        byte[] pdfBytes,
        String sha256Checksum,
        long sizeBytes,
        PdfTemplateType templateType
) {
    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof PdfRenderResult that)) {
            return false;
        }
        return sizeBytes == that.sizeBytes
                && Arrays.equals(pdfBytes, that.pdfBytes)
                && Objects.equals(sha256Checksum, that.sha256Checksum)
                && templateType == that.templateType;
    }

    @Override
    public int hashCode() {
        int result = Objects.hash(sha256Checksum, sizeBytes, templateType);
        result = 31 * result + Arrays.hashCode(pdfBytes);
        return result;
    }

    @Override
    public String toString() {
        return "PdfRenderResult[pdfBytesLength=" + (pdfBytes == null ? 0 : pdfBytes.length)
                + ", sha256Checksum=" + sha256Checksum
                + ", sizeBytes=" + sizeBytes
                + ", templateType=" + templateType + "]";
    }
}
