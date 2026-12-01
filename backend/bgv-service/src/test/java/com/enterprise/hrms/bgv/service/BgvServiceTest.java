package com.enterprise.hrms.bgv.service;

import com.enterprise.hrms.bgv.entity.BgvCase;
import com.enterprise.hrms.bgv.entity.BgvReportItem;
import com.enterprise.hrms.bgv.repository.BgvCaseRepository;
import com.enterprise.hrms.bgv.repository.BgvReportItemRepository;
import com.enterprise.hrms.bgv.service.BgvService.BgvWebhookPayload;
import com.enterprise.hrms.bgv.service.BgvService.InitiateBgvRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class BgvServiceTest {

    private static final String SECRET = "test-secret";

    private BgvCaseRepository caseRepository;
    private BgvReportItemRepository itemRepository;
    private BgvService service;

    @BeforeEach
    void setUp() {
        caseRepository = mock(BgvCaseRepository.class);
        itemRepository = mock(BgvReportItemRepository.class);
        service = new BgvService(caseRepository, itemRepository, SECRET);
    }

    @Test
    void getCaseAndInitiateCaseShouldHandleFoundNotFoundAndExisting() {
        when(caseRepository.findByApplicationId("MISSING")).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.getCaseByApplicationId("MISSING"))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(e -> ((ResponseStatusException) e).getStatusCode())
                .isEqualTo(HttpStatus.NOT_FOUND);

        when(caseRepository.save(any(BgvCase.class))).thenAnswer(inv -> inv.getArgument(0));
        when(itemRepository.saveAll(anyList())).thenAnswer(inv -> inv.getArgument(0));
        when(itemRepository.findByBgvCaseId(any())).thenReturn(List.of());

        var created = service.initiateCase(new InitiateBgvRequest("APP-1", "AUTHBRIDGE", null));
        assertThat(created.overallStatus()).isEqualTo("PENDING");
        assertThat(created.checks()).hasSize(5);

        BgvCase existingCase = new BgvCase();
        existingCase.setBgvCaseId("BGV-9001");
        existingCase.setApplicationId("APP-2");
        existingCase.setVendorCode("HIRERIGHT");
        existingCase.setOverallStatus("GREEN");
        BgvReportItem item = new BgvReportItem();
        item.setBgvCaseId("BGV-9001");
        item.setCheckType("EDUCATION");
        item.setStatus("GREEN");

        when(caseRepository.findByApplicationId("APP-2")).thenReturn(Optional.of(existingCase));
        when(itemRepository.findByBgvCaseId("BGV-9001")).thenReturn(List.of(item));

        var existing = service.initiateCase(new InitiateBgvRequest("APP-2", "HIRERIGHT", List.of("EDUCATION")));
        assertThat(existing.bgvCaseId()).isEqualTo("BGV-9001");
        assertThat(existing.checks()).hasSize(1);

        var fetched = service.getCaseByApplicationId("APP-2");
        assertThat(fetched.vendorCode()).isEqualTo("HIRERIGHT");
    }

    @Test
    void webhookUpdateShouldVerifyHmacAndComputeOverallStatus() {
        var payload = new BgvWebhookPayload("BGV-9001", "EDUCATION", "GREEN", "DOC-1", "abc123");
        String sig = BgvService.computeHmac(SECRET, BgvService.canonicalPayload(payload), "HmacSHA256");

        assertThatThrownBy(() -> service.handleWebhookUpdate(null, payload))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(e -> ((ResponseStatusException) e).getStatusCode())
                .isEqualTo(HttpStatus.UNAUTHORIZED);

        assertThatThrownBy(() -> service.handleWebhookUpdate("  ", payload))
                .isInstanceOf(ResponseStatusException.class);

        assertThatThrownBy(() -> service.handleWebhookUpdate("bad-sig", payload))
                .isInstanceOf(ResponseStatusException.class);

        when(caseRepository.findByBgvCaseId("BGV-9001")).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.handleWebhookUpdate("sha256=" + sig, payload))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(e -> ((ResponseStatusException) e).getStatusCode())
                .isEqualTo(HttpStatus.NOT_FOUND);

        BgvCase bgvCase = new BgvCase();
        bgvCase.setBgvCaseId("BGV-9001");
        bgvCase.setApplicationId("APP-1");
        bgvCase.setVendorCode("AUTHBRIDGE");

        BgvReportItem edu = new BgvReportItem();
        edu.setBgvCaseId("BGV-9001");
        edu.setCheckType("EDUCATION");
        edu.setStatus("GREEN");

        BgvReportItem crim = new BgvReportItem();
        crim.setBgvCaseId("BGV-9001");
        crim.setCheckType("CRIMINAL");

        when(caseRepository.findByBgvCaseId("BGV-9001")).thenReturn(Optional.of(bgvCase));
        when(itemRepository.findByBgvCaseIdAndCheckType("BGV-9001", "EDUCATION")).thenReturn(Optional.empty());
        when(itemRepository.save(any(BgvReportItem.class))).thenAnswer(inv -> inv.getArgument(0));
        when(caseRepository.save(any(BgvCase.class))).thenAnswer(inv -> inv.getArgument(0));

        // 1) All GREEN -> overall GREEN
        when(itemRepository.findByBgvCaseId("BGV-9001")).thenReturn(List.of(edu));
        var greenResp = service.handleWebhookUpdate(sig, payload);
        assertThat(greenResp.overallStatus()).isEqualTo("GREEN");

        // 2) AMBER -> overall AMBER
        crim.setStatus("AMBER");
        var amberPayload = new BgvWebhookPayload("BGV-9001", "CRIMINAL", "AMBER", "DOC-2", "def");
        String amberSig = "sha256=" + BgvService.computeHmac(SECRET, BgvService.canonicalPayload(amberPayload), "HmacSHA256");
        when(itemRepository.findByBgvCaseIdAndCheckType("BGV-9001", "CRIMINAL")).thenReturn(Optional.of(crim));
        when(itemRepository.findByBgvCaseId("BGV-9001")).thenReturn(List.of(edu, crim));
        assertThat(service.handleWebhookUpdate(amberSig, amberPayload).overallStatus()).isEqualTo("AMBER");

        // 3) RED -> overall RED
        crim.setStatus("RED");
        var redPayload = new BgvWebhookPayload("BGV-9001", "CRIMINAL", "RED", "DOC-2", "def");
        String redSig = BgvService.computeHmac(SECRET, BgvService.canonicalPayload(redPayload), "HmacSHA256");
        assertThat(service.handleWebhookUpdate(redSig, redPayload).overallStatus()).isEqualTo("RED");

        // 4) PENDING -> overall PENDING
        crim.setStatus("PENDING");
        var pendingPayload = new BgvWebhookPayload("BGV-9001", "CRIMINAL", "PENDING", null, null);
        String pendingSig = BgvService.computeHmac(SECRET, BgvService.canonicalPayload(pendingPayload), "HmacSHA256");
        assertThat(service.handleWebhookUpdate(pendingSig, pendingPayload).overallStatus()).isEqualTo("PENDING");
    }

    @Test
    void computeHmacShouldWrapInvalidAlgorithm() {
        assertThatThrownBy(() -> BgvService.computeHmac(SECRET, "data", "INVALID_ALG"))
                .isInstanceOf(IllegalStateException.class);
    }
}
