package com.enterprise.hrms.notification.controller;

import com.enterprise.hrms.notification.dto.RenderPdfRequest;
import com.enterprise.hrms.notification.dto.RenderPdfResponse;
import com.enterprise.hrms.notification.dto.SendNotificationRequest;
import com.enterprise.hrms.notification.entity.NotificationRecord;
import com.enterprise.hrms.notification.service.NotificationService;
import com.enterprise.hrms.notification.service.PdfRenderResult;
import com.enterprise.hrms.notification.service.PdfRenderService;
import com.enterprise.hrms.notification.service.WormStorageService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

/**
 * REST controller for notification dispatch and OpenPDF document rendering.
 */
@RestController
@RequestMapping("/api/v1/notifications")
public class NotificationController {

    private final NotificationService notificationService;
    private final PdfRenderService pdfRenderService;
    private final WormStorageService wormStorageService;

    public NotificationController(
            NotificationService notificationService,
            PdfRenderService pdfRenderService,
            WormStorageService wormStorageService) {
        this.notificationService = notificationService;
        this.pdfRenderService = pdfRenderService;
        this.wormStorageService = wormStorageService;
    }

    @PostMapping("/send")
    public ResponseEntity<NotificationRecord> sendNotification(
            @Valid @RequestBody SendNotificationRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(notificationService.sendNotification(request));
    }

    @GetMapping
    public List<NotificationRecord> listNotifications(
            @RequestParam(required = false) String recipient) {
        return notificationService.listNotifications(recipient);
    }

    @PatchMapping("/{id}/read")
    public NotificationRecord markAsRead(@PathVariable UUID id) {
        return notificationService.markAsRead(id);
    }

    @PostMapping("/mark-all-read")
    public java.util.Map<String, Integer> markAllAsRead(
            @RequestParam(required = false) String recipient) {
        return java.util.Map.of("updated", notificationService.markAllAsRead(recipient));
    }

    @PostMapping("/render-pdf")
    public ResponseEntity<RenderPdfResponse> renderPdf(
            @Valid @RequestBody RenderPdfRequest request) {
        PdfRenderResult rendered = pdfRenderService.renderPdf(
                request.templateType(),
                request.recipientName(),
                request.variables());

        String docId = UUID.randomUUID().toString();
        String s3ObjectKey = null;
        if (request.uploadToWorm()) {
            s3ObjectKey = wormStorageService.storePdf(
                    docId,
                    rendered.pdfBytes(),
                    rendered.sha256Checksum(),
                    rendered.templateType().name());
        }

        return ResponseEntity.ok(new RenderPdfResponse(
                docId,
                rendered.sha256Checksum(),
                rendered.sizeBytes(),
                s3ObjectKey));
    }
}
