package com.enterprise.hrms.bgv.controller;

import com.enterprise.hrms.bgv.service.BgvService;
import com.enterprise.hrms.bgv.service.BgvService.BgvCaseResponse;
import com.enterprise.hrms.bgv.service.BgvService.BgvCheckDto;
import com.enterprise.hrms.bgv.service.BgvService.BgvWebhookPayload;
import com.enterprise.hrms.bgv.service.BgvService.InitiateBgvRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class BgvControllerTest {

    private BgvService service;
    private BgvController controller;

    @BeforeEach
    void setUp() {
        service = mock(BgvService.class);
        controller = new BgvController(service);
    }

    @Test
    void endpointsShouldDelegateToService() {
        var resp = new BgvCaseResponse("BGV-9001", "APP-1", "AUTHBRIDGE", "GREEN",
                List.of(new BgvCheckDto("EDUCATION", "GREEN", "DOC-1", "abc")));

        when(service.getCaseByApplicationId("APP-1")).thenReturn(resp);
        assertThat(controller.getCase("APP-1").getStatusCode()).isEqualTo(HttpStatus.OK);

        var initReq = new InitiateBgvRequest("APP-1", "AUTHBRIDGE", List.of("EDUCATION"));
        when(service.initiateCase(initReq)).thenReturn(resp);
        assertThat(controller.initiateCase(initReq).getStatusCode()).isEqualTo(HttpStatus.CREATED);

        var webhookReq = new BgvWebhookPayload("BGV-9001", "EDUCATION", "GREEN", "DOC-1", "abc");
        when(service.handleWebhookUpdate("sig", webhookReq)).thenReturn(resp);
        assertThat(controller.handleWebhookUpdate("sig", webhookReq).getStatusCode()).isEqualTo(HttpStatus.OK);
    }
}
