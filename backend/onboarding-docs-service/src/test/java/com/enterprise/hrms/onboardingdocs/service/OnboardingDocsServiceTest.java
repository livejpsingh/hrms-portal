package com.enterprise.hrms.onboardingdocs.service;

import com.enterprise.hrms.onboardingdocs.entity.LegalDocument;
import com.enterprise.hrms.onboardingdocs.repository.LegalDocumentRepository;
import com.enterprise.hrms.onboardingdocs.service.OnboardingDocsService.GenerateDocsRequest;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpServer;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.net.InetSocketAddress;
import java.util.concurrent.atomic.AtomicReference;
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
    void packetGenerationSurvivesAuditOutageAndSendsDocumentReferences() throws Exception {
        var server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        var body = new AtomicReference<byte[]>();
        server.createContext("/api/v1/audit/events", exchange -> {
            try (exchange) {
                if ("POST".equals(exchange.getRequestMethod())) {
                    body.set(exchange.getRequestBody().readAllBytes());
                }
                exchange.sendResponseHeaders(503, -1);
            }
        });
        server.start();
        var previous = RequestContextHolder.getRequestAttributes();
        try {
            ReflectionTestUtils.setField(service, "auditLogServiceUrl",
                    "http://127.0.0.1:" + server.getAddress().getPort() + "/");
            var request = new MockHttpServletRequest();
            request.addHeader("X-Request-Id", "request-42");
            request.addHeader("X-User-Id", "reviewer");
            request.addHeader("X-User-Roles", "ROLE_HR_OPS");
            RequestContextHolder.setRequestAttributes(new ServletRequestAttributes(request));

            when(repository.saveAll(anyList())).thenAnswer(call -> call.getArgument(0));
            var packet = service.generateDocuments(new GenerateDocsRequest("APP-42", "EMP-42", List.of("NDA"), true));
            assertThat(packet.documents()).hasSize(1);

            assertThat(body.get()).isNotEmpty();
            var mapper = new ObjectMapper();
            var event = mapper.readTree(body.get());
            assertThat(event.path("entityId").asText()).isEqualTo("APP-42");
            assertThat(event.path("correlationId").asText()).isEqualTo("request-42");
            assertThat(event.path("actorId").asText()).isEqualTo("reviewer");
            assertThat(event.path("action").asText()).isEqualTo("ONBOARDING_DOCS_GENERATED");
            var diff = mapper.readTree(event.path("diffJson").asText());
            assertThat(diff.path("docIds").get(0).asText()).isEqualTo(packet.documents().getFirst().getDocId());
        } finally {
            RequestContextHolder.setRequestAttributes(previous);
            server.stop(0);
        }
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
