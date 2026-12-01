package com.enterprise.hrms.onboardingdocs.service;

import com.enterprise.hrms.onboardingdocs.entity.LegalDocument;
import com.enterprise.hrms.onboardingdocs.repository.LegalDocumentRepository;
import com.enterprise.hrms.onboardingdocs.service.OnboardingDocsService.GenerateDocsRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class OnboardingDocsServiceTest {

    private LegalDocumentRepository repository;
    private OnboardingDocsService service;

    @BeforeEach
    void setUp() {
        repository = mock(LegalDocumentRepository.class);
        service = new OnboardingDocsService(repository);
    }

    @Test
    void generateAndListDocumentsShouldPersistWormMetadata() {
        when(repository.saveAll(anyList())).thenAnswer(inv -> inv.getArgument(0));

        var reqWithEsign = new GenerateDocsRequest("APP-2026-001", "EMP1001",
                List.of("OFFER_LETTER", "NDA"), true);
        var resp = service.generateDocuments(reqWithEsign);

        assertThat(resp.batchId()).startsWith("ONB-BATCH-");
        assertThat(resp.status()).isEqualTo("GENERATING_PDF_AND_ESIGN");
        assertThat(resp.documents()).hasSize(2);
        assertThat(resp.documents().getFirst().isWormLocked()).isTrue();
        assertThat(resp.documents().getFirst().getEsignStatus()).isEqualTo("INITIATED");
        assertThat(resp.documents().getFirst().getSha256Checksum()).hasSize(64);

        var reqNoEsign = new GenerateDocsRequest("APP-2026-002", null,
                List.of("JOINING_LETTER"), false);
        var respNoEsign = service.generateDocuments(reqNoEsign);
        assertThat(respNoEsign.documents().getFirst().getEsignStatus()).isEqualTo("NOT_REQUIRED");

        when(repository.findByApplicationId("APP-2026-001")).thenReturn(resp.documents());
        assertThat(service.getDocumentsByApplicationId("APP-2026-001")).hasSize(2);
    }

    @Test
    void downloadDocumentShouldReturnPdfAndChecksumOrThrow404() {
        when(repository.findByDocId("MISSING")).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.downloadDocument("MISSING"))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(e -> ((ResponseStatusException) e).getStatusCode())
                .isEqualTo(HttpStatus.NOT_FOUND);

        LegalDocument doc = new LegalDocument();
        doc.setDocId("DOC-OFFER-1");
        doc.setApplicationId("APP-2026-001");
        doc.setDocType("OFFER_LETTER");
        doc.setSha256Checksum("deadbeef");
        when(repository.findByDocId("DOC-OFFER-1")).thenReturn(Optional.of(doc));

        var downloaded = service.downloadDocument("DOC-OFFER-1");
        assertThat(new String(downloaded.content(), StandardCharsets.UTF_8)).startsWith("%PDF-1.4");
        assertThat(downloaded.sha256Checksum()).isEqualTo("deadbeef");
        assertThat(downloaded.filename()).isEqualTo("DOC-OFFER-1.pdf");
    }

    @Test
    void sha256HexShouldWrapInvalidAlgorithm() {
        assertThatThrownBy(() -> OnboardingDocsService.sha256Hex("test".getBytes(StandardCharsets.UTF_8), "NO_SUCH_ALG"))
                .isInstanceOf(IllegalStateException.class);
    }
}
