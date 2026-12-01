package com.enterprise.hrms.notification.dto;

import com.enterprise.hrms.notification.service.PdfTemplateType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.Map;

/**
 * Request payload for rendering an HR PDF document and optionally archiving it to WORM S3.
 */
public record RenderPdfRequest(
        @NotNull PdfTemplateType templateType,
        @NotBlank String recipientName,
        Map<String, String> variables,
        boolean uploadToWorm
) {
}
