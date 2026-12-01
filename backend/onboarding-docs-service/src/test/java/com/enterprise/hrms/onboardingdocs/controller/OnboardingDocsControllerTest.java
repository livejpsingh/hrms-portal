package com.enterprise.hrms.onboardingdocs.controller;

import com.enterprise.hrms.onboardingdocs.entity.LegalDocument;
import com.enterprise.hrms.onboardingdocs.service.OnboardingDocsService;
import com.enterprise.hrms.onboardingdocs.service.OnboardingDocsService.DownloadedDocument;
import com.enterprise.hrms.onboardingdocs.service.OnboardingDocsService.GenerateDocsRequest;
import com.enterprise.hrms.onboardingdocs.service.OnboardingDocsService.GenerateDocsResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;

import java.nio.charset.StandardCharsets;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class OnboardingDocsControllerTest {

    private OnboardingDocsService service;
    private OnboardingDocsController controller;

    @BeforeEach
    void setUp() {
        service = mock(OnboardingDocsService.class);
        controller = new OnboardingDocsController(service);
    }

    @Test
    void endpointsShouldDelegateToServiceAndSetDownloadHeaders() {
        LegalDocument doc = new LegalDocument();
        doc.setDocId("DOC-OFFER-1");
        doc.setApplicationId("APP-2026-001");

        var genReq = new GenerateDocsRequest("APP-2026-001", "EMP1001", List.of("OFFER_LETTER"), true);
        var genResp = new GenerateDocsResponse("ONB-BATCH-88", "GENERATING_PDF_AND_ESIGN", List.of(doc));
        when(service.generateDocuments(genReq)).thenReturn(genResp);

        var accepted = controller.generateDocuments(genReq);
        assertThat(accepted.getStatusCode()).isEqualTo(HttpStatus.ACCEPTED);
        assertThat(accepted.getBody().batchId()).isEqualTo("ONB-BATCH-88");

        when(service.getDocumentsByApplicationId("APP-2026-001")).thenReturn(List.of(doc));
        var listResp = controller.getDocuments("APP-2026-001");
        assertThat(listResp.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(listResp.getBody()).hasSize(1);

        byte[] pdfBytes = "%PDF-1.4\n%%EOF\n".getBytes(StandardCharsets.UTF_8);
        when(service.downloadDocument("DOC-OFFER-1"))
                .thenReturn(new DownloadedDocument(pdfBytes, "sha256-hash", "DOC-OFFER-1.pdf"));

        var downloadResp = controller.downloadDocument("DOC-OFFER-1");
        assertThat(downloadResp.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(downloadResp.getHeaders().getContentType()).isEqualTo(MediaType.APPLICATION_PDF);
        assertThat(downloadResp.getHeaders().getFirst("X-Content-Sha256")).isEqualTo("sha256-hash");
        assertThat(downloadResp.getHeaders().getFirst(HttpHeaders.CONTENT_DISPOSITION))
                .contains("DOC-OFFER-1.pdf");
        assertThat(downloadResp.getBody()).isEqualTo(pdfBytes);
    }
}
