package com.enterprise.hrms.notification.controller;

import com.enterprise.hrms.notification.dto.RenderPdfRequest;
import com.enterprise.hrms.notification.dto.RenderPdfResponse;
import com.enterprise.hrms.notification.dto.SendNotificationRequest;
import com.enterprise.hrms.notification.entity.NotificationChannel;
import com.enterprise.hrms.notification.entity.NotificationRecord;
import com.enterprise.hrms.notification.entity.NotificationStatus;
import com.enterprise.hrms.notification.service.NotificationService;
import com.enterprise.hrms.notification.service.PdfRenderResult;
import com.enterprise.hrms.notification.service.PdfRenderService;
import com.enterprise.hrms.notification.service.PdfTemplateType;
import com.enterprise.hrms.notification.service.WormStorageService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class NotificationControllerTest {

    private NotificationService notificationService;
    private PdfRenderService pdfRenderService;
    private WormStorageService wormStorageService;
    private NotificationController controller;

    @BeforeEach
    void setUp() {
        notificationService = mock(NotificationService.class);
        pdfRenderService = mock(PdfRenderService.class);
        wormStorageService = mock(WormStorageService.class);
        controller = new NotificationController(notificationService, pdfRenderService, wormStorageService);
    }

    @Test
    void sendAndListNotificationsShouldDelegateToService() {
        NotificationRecord record = new NotificationRecord();
        record.setRecipient("bob@enterprise.com");
        record.setStatus(NotificationStatus.SENT);

        SendNotificationRequest req = new SendNotificationRequest(
                "bob@enterprise.com", NotificationChannel.IN_APP, "JOINING_LETTER", "Welcome");
        when(notificationService.sendNotification(req)).thenReturn(record);

        ResponseEntity<NotificationRecord> sendResp = controller.sendNotification(req);
        assertThat(sendResp.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(sendResp.getBody()).isSameAs(record);

        when(notificationService.listNotifications("bob@enterprise.com")).thenReturn(List.of(record));
        assertThat(controller.listNotifications("bob@enterprise.com")).containsExactly(record);

        UUID notifId = UUID.randomUUID();
        record.setReadFlag(true);
        when(notificationService.markAsRead(notifId)).thenReturn(record);
        assertThat(controller.markAsRead(notifId).isReadFlag()).isTrue();

        when(notificationService.markAllAsRead("bob@enterprise.com")).thenReturn(2);
        assertThat(controller.markAllAsRead("bob@enterprise.com")).containsEntry("updated", 2);
    }

    @Test
    void renderPdfShouldOptionallyUploadToWorm() {
        byte[] bytes = new byte[]{1, 2, 3, 4};
        PdfRenderResult result = new PdfRenderResult(bytes, "deadbeef", 4L, PdfTemplateType.OFFER_LETTER);
        when(pdfRenderService.renderPdf(PdfTemplateType.OFFER_LETTER, "Jane Doe", Map.of("Role", "SWE")))
                .thenReturn(result);
        when(wormStorageService.storePdf(anyString(), eq(bytes), eq("deadbeef"), eq("OFFER_LETTER")))
                .thenReturn("worm/offer_letter/doc.pdf");

        RenderPdfRequest withWorm = new RenderPdfRequest(
                PdfTemplateType.OFFER_LETTER, "Jane Doe", Map.of("Role", "SWE"), true);
        ResponseEntity<RenderPdfResponse> wormResp = controller.renderPdf(withWorm);
        assertThat(wormResp.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(wormResp.getBody().docId()).isNotBlank();
        assertThat(wormResp.getBody().sha256Checksum()).isEqualTo("deadbeef");
        assertThat(wormResp.getBody().sizeBytes()).isEqualTo(4L);
        assertThat(wormResp.getBody().s3ObjectKey()).isEqualTo("worm/offer_letter/doc.pdf");

        RenderPdfRequest withoutWorm = new RenderPdfRequest(
                PdfTemplateType.OFFER_LETTER, "Jane Doe", Map.of("Role", "SWE"), false);
        ResponseEntity<RenderPdfResponse> noWormResp = controller.renderPdf(withoutWorm);
        assertThat(noWormResp.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(noWormResp.getBody().s3ObjectKey()).isNull();
        verify(wormStorageService, never()).storePdf(any(), any(), any(), eq("NDA"));
    }
}
