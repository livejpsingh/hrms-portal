package com.enterprise.hrms.bgv.controller;

import com.enterprise.hrms.bgv.service.BgvService;
import com.enterprise.hrms.bgv.service.BgvService.BgvCaseResponse;
import com.enterprise.hrms.bgv.service.BgvService.BgvWebhookPayload;
import com.enterprise.hrms.bgv.service.BgvService.InitiateBgvRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST controller for BGV case initiation, status retrieval, and signed vendor webhook updates.
 */
@RestController
@RequestMapping("/api/v1/bgv")
public class BgvController {

    private final BgvService bgvService;

    public BgvController(BgvService bgvService) {
        this.bgvService = bgvService;
    }

    @GetMapping("/cases/{applicationId}")
    public ResponseEntity<BgvCaseResponse> getCase(@PathVariable String applicationId) {
        return ResponseEntity.ok(bgvService.getCaseByApplicationId(applicationId));
    }

    @PostMapping("/cases")
    public ResponseEntity<BgvCaseResponse> initiateCase(@Valid @RequestBody InitiateBgvRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(bgvService.initiateCase(request));
    }

    @PostMapping("/webhooks/update")
    public ResponseEntity<BgvCaseResponse> handleWebhookUpdate(
            @RequestHeader(value = "X-BGV-Signature", required = false) String signature,
            @Valid @RequestBody BgvWebhookPayload payload) {
        return ResponseEntity.ok(bgvService.handleWebhookUpdate(signature, payload));
    }
}
