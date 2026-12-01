package com.enterprise.hrms.bgv.service;

import com.enterprise.hrms.bgv.entity.BgvCase;
import com.enterprise.hrms.bgv.entity.BgvReportItem;
import com.enterprise.hrms.bgv.repository.BgvCaseRepository;
import com.enterprise.hrms.bgv.repository.BgvReportItemRepository;
import jakarta.validation.constraints.NotBlank;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;

/**
 * Service managing BGV case initiation, granular check retrieval, and HMAC-SHA256 verified vendor webhooks.
 */
@Service
public class BgvService {

    static final List<String> DEFAULT_CHECKS = List.of(
            "EDUCATION", "EMPLOYMENT", "CRIMINAL", "ADDRESS", "UAN_HISTORY"
    );

    private final BgvCaseRepository caseRepository;
    private final BgvReportItemRepository itemRepository;
    private final String webhookSecret;

    public BgvService(
            BgvCaseRepository caseRepository,
            BgvReportItemRepository itemRepository,
            @Value("${bgv.webhook.secret:}") String webhookSecret) {
        this.caseRepository = caseRepository;
        this.itemRepository = itemRepository;
        this.webhookSecret = webhookSecret;
    }

    @Transactional(readOnly = true)
    public BgvCaseResponse getCaseByApplicationId(String applicationId) {
        BgvCase bgvCase = caseRepository.findByApplicationId(applicationId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "BGV case not found for application: " + applicationId));
        List<BgvReportItem> items = itemRepository.findByBgvCaseId(bgvCase.getBgvCaseId());
        return toResponse(bgvCase, items);
    }

    @Transactional
    public BgvCaseResponse initiateCase(InitiateBgvRequest request) {
        BgvCase bgvCase = caseRepository.findByApplicationId(request.applicationId())
                .orElseGet(() -> {
                    BgvCase created = new BgvCase();
                    created.setBgvCaseId("BGV-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
                    created.setApplicationId(request.applicationId());
                    created.setVendorCode(request.vendorCode());
                    created.setOverallStatus("PENDING");
                    return caseRepository.save(created);
                });

        List<String> checkTypes = (request.checkTypes() == null || request.checkTypes().isEmpty())
                ? DEFAULT_CHECKS
                : request.checkTypes();

        List<BgvReportItem> existing = itemRepository.findByBgvCaseId(bgvCase.getBgvCaseId());
        if (existing.isEmpty()) {
            List<BgvReportItem> items = checkTypes.stream().map(type -> {
                BgvReportItem item = new BgvReportItem();
                item.setBgvCaseId(bgvCase.getBgvCaseId());
                item.setCheckType(type);
                item.setStatus("PENDING");
                return item;
            }).toList();
            existing = itemRepository.saveAll(items);
        }

        return toResponse(bgvCase, existing);
    }

    @Transactional
    public BgvCaseResponse handleWebhookUpdate(String signatureHeader, BgvWebhookPayload payload) {
        verifySignature(signatureHeader, canonicalPayload(payload));

        BgvCase bgvCase = caseRepository.findByBgvCaseId(payload.bgvCaseId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "BGV case not found: " + payload.bgvCaseId()));

        BgvReportItem item = itemRepository.findByBgvCaseIdAndCheckType(payload.bgvCaseId(), payload.checkType())
                .orElseGet(() -> {
                    BgvReportItem created = new BgvReportItem();
                    created.setBgvCaseId(payload.bgvCaseId());
                    created.setCheckType(payload.checkType());
                    return created;
                });

        item.setStatus(payload.status());
        item.setDocId(payload.docId());
        item.setSha256(payload.sha256());
        itemRepository.save(item);

        List<BgvReportItem> allItems = itemRepository.findByBgvCaseId(bgvCase.getBgvCaseId());
        String overall = computeOverallStatus(allItems);
        bgvCase.setOverallStatus(overall);
        if ("GREEN".equals(overall) || "RED".equals(overall)) {
            bgvCase.setCompletedAt(Instant.now());
        }
        caseRepository.save(bgvCase);

        return toResponse(bgvCase, allItems);
    }

    static String canonicalPayload(BgvWebhookPayload payload) {
        return payload.bgvCaseId() + ":" + payload.checkType() + ":" + payload.status();
    }

    void verifySignature(String signatureHeader, String data) {
        if (signatureHeader == null || signatureHeader.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Missing X-BGV-Signature header");
        }
        String normalized = signatureHeader.startsWith("sha256=")
                ? signatureHeader.substring("sha256=".length())
                : signatureHeader;
        String expected = computeHmac(webhookSecret, data, "HmacSHA256");
        boolean valid = MessageDigest.isEqual(
                expected.getBytes(StandardCharsets.UTF_8),
                normalized.toLowerCase().getBytes(StandardCharsets.UTF_8));
        if (!valid) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid X-BGV-Signature");
        }
    }

    static String computeHmac(String secret, String data, String algorithm) {
        try {
            Mac mac = Mac.getInstance(algorithm);
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), algorithm));
            byte[] raw = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(raw);
        } catch (GeneralSecurityException ex) {
            throw new IllegalStateException("Failed to compute HMAC signature", ex);
        }
    }

    private static String computeOverallStatus(List<BgvReportItem> items) {
        boolean hasRed = items.stream().anyMatch(i -> "RED".equals(i.getStatus()));
        if (hasRed) {
            return "RED";
        }
        boolean hasAmber = items.stream().anyMatch(i -> "AMBER".equals(i.getStatus()));
        if (hasAmber) {
            return "AMBER";
        }
        boolean allGreen = !items.isEmpty() && items.stream().allMatch(i -> "GREEN".equals(i.getStatus()));
        return allGreen ? "GREEN" : "PENDING";
    }

    private static BgvCaseResponse toResponse(BgvCase bgvCase, List<BgvReportItem> items) {
        List<BgvCheckDto> checks = items.stream()
                .map(i -> new BgvCheckDto(i.getCheckType(), i.getStatus(), i.getDocId(), i.getSha256()))
                .toList();
        return new BgvCaseResponse(
                bgvCase.getBgvCaseId(),
                bgvCase.getApplicationId(),
                bgvCase.getVendorCode(),
                bgvCase.getOverallStatus(),
                checks
        );
    }

    public record InitiateBgvRequest(
            @NotBlank String applicationId,
            @NotBlank String vendorCode,
            List<String> checkTypes
    ) {
    }

    public record BgvWebhookPayload(
            @NotBlank String bgvCaseId,
            @NotBlank String checkType,
            @NotBlank String status,
            String docId,
            String sha256
    ) {
    }

    public record BgvCheckDto(
            String checkType,
            String status,
            String docId,
            String sha256
    ) {
    }

    public record BgvCaseResponse(
            String bgvCaseId,
            String applicationId,
            String vendorCode,
            String overallStatus,
            List<BgvCheckDto> checks
    ) {
    }
}
