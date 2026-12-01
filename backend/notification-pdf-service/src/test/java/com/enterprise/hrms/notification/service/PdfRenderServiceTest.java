package com.enterprise.hrms.notification.service;

import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class PdfRenderServiceTest {

    private final PdfRenderService service = new PdfRenderService();

    @Test
    void renderPdfShouldGenerateValidPdfAndSha256ForAllTemplates() {
        for (PdfTemplateType type : PdfTemplateType.values()) {
            PdfRenderResult result = service.renderPdf(
                    type,
                    "Jane Doe",
                    Map.of("Employee ID", "EMP-1001", "Department", "Engineering"));

            assertThat(result.templateType()).isEqualTo(type);
            assertThat(result.sizeBytes()).isGreaterThan(100L);
            assertThat(result.pdfBytes()).hasSize((int) result.sizeBytes());
            String header = new String(result.pdfBytes(), 0, 5, StandardCharsets.US_ASCII);
            assertThat(header).isEqualTo("%PDF-");
            assertThat(result.sha256Checksum()).hasSize(64).matches("[0-9a-f]{64}");
        }
    }

    @Test
    void renderPdfShouldHandleNullAndEmptyVariables() {
        PdfRenderResult nullVars = service.renderPdf(PdfTemplateType.NDA, "John Smith", null);
        PdfRenderResult emptyVars = service.renderPdf(PdfTemplateType.PAYSLIP, "John Smith", Map.of());

        assertThat(nullVars.sizeBytes()).isGreaterThan(0L);
        assertThat(emptyVars.sizeBytes()).isGreaterThan(0L);
    }

    @Test
    void renderPdfShouldThrowOnInvalidDigestAlgorithm() {
        PdfRenderService invalid = new PdfRenderService("INVALID-ALG");
        assertThatThrownBy(() -> invalid.renderPdf(PdfTemplateType.OFFER_LETTER, "Jane Doe", null))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("Unsupported digest algorithm");
    }
}
