package com.enterprise.hrms.notification.service;

import com.enterprise.hrms.notification.dto.SendNotificationRequest;
import com.enterprise.hrms.notification.entity.NotificationChannel;
import com.enterprise.hrms.notification.entity.NotificationRecord;
import com.enterprise.hrms.notification.entity.NotificationStatus;
import com.enterprise.hrms.notification.repository.NotificationRecordRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class NotificationServiceTest {

    private NotificationRecordRepository repository;
    private NotificationService service;

    @BeforeEach
    void setUp() {
        repository = mock(NotificationRecordRepository.class);
        service = new NotificationService(repository);
    }

    @Test
    void sendNotificationShouldPersistSentRecord() {
        when(repository.save(any(NotificationRecord.class))).thenAnswer(inv -> inv.getArgument(0));

        SendNotificationRequest req = new SendNotificationRequest(
                "alice@enterprise.com",
                NotificationChannel.EMAIL,
                "OFFER_LETTER",
                "Offer Letter Ready"
        );

        NotificationRecord saved = service.sendNotification(req);
        assertThat(saved.getRecipient()).isEqualTo("alice@enterprise.com");
        assertThat(saved.getChannel()).isEqualTo(NotificationChannel.EMAIL);
        assertThat(saved.getTemplateCode()).isEqualTo("OFFER_LETTER");
        assertThat(saved.getSubject()).isEqualTo("Offer Letter Ready");
        assertThat(saved.getStatus()).isEqualTo(NotificationStatus.SENT);
        assertThat(saved.getSentAt()).isNotNull();
        verify(repository).save(any(NotificationRecord.class));
    }

    @Test
    void listNotificationsShouldFilterOrReturnAll() {
        NotificationRecord r1 = new NotificationRecord();
        r1.setRecipient("alice@enterprise.com");
        when(repository.findByRecipientOrderBySentAtDesc("alice@enterprise.com")).thenReturn(List.of(r1));
        when(repository.findAllByOrderBySentAtDesc()).thenReturn(List.of(r1));

        assertThat(service.listNotifications("alice@enterprise.com")).hasSize(1);
        assertThat(service.listNotifications(null)).hasSize(1);
        assertThat(service.listNotifications("   ")).hasSize(1);

        verify(repository).findByRecipientOrderBySentAtDesc("alice@enterprise.com");
        verify(repository, org.mockito.Mockito.times(2)).findAllByOrderBySentAtDesc();
    }

    @Test
    void markAsReadAndMarkAllAsReadShouldUpdateReadFlags() {
        UUID id = UUID.randomUUID();
        NotificationRecord unread = new NotificationRecord();
        unread.setId(id);
        unread.setReadFlag(false);

        NotificationRecord alreadyRead = new NotificationRecord();
        alreadyRead.setReadFlag(true);

        when(repository.findById(id)).thenReturn(Optional.of(unread));
        when(repository.save(any(NotificationRecord.class))).thenAnswer(inv -> inv.getArgument(0));
        NotificationRecord marked = service.markAsRead(id);
        assertThat(marked.isReadFlag()).isTrue();
        assertThat(marked.getReadAt()).isNotNull();

        UUID missingId = UUID.randomUUID();
        when(repository.findById(missingId)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.markAsRead(missingId))
                .isInstanceOf(ResponseStatusException.class);

        unread.setReadFlag(false);
        when(repository.findByRecipientOrderBySentAtDesc("alice@enterprise.com"))
                .thenReturn(List.of(unread, alreadyRead));
        int count = service.markAllAsRead("alice@enterprise.com");
        assertThat(count).isEqualTo(1);
    }
}
