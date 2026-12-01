package com.enterprise.hrms.notification.service;

import com.enterprise.hrms.notification.dto.SendNotificationRequest;
import com.enterprise.hrms.notification.entity.NotificationRecord;
import com.enterprise.hrms.notification.entity.NotificationStatus;
import com.enterprise.hrms.notification.repository.NotificationRecordRepository;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;

/**
 * Persists and dispatches multi-channel notifications.
 */
@Service
public class NotificationService {

    private final NotificationRecordRepository repository;

    public NotificationService(NotificationRecordRepository repository) {
        this.repository = repository;
    }

    /**
     * Persists a notification record and marks it as {@link NotificationStatus#SENT}.
     */
    public NotificationRecord sendNotification(SendNotificationRequest request) {
        NotificationRecord record = new NotificationRecord();
        record.setRecipient(request.recipient());
        record.setChannel(request.channel());
        record.setTemplateCode(request.templateCode());
        record.setSubject(request.subject());
        record.setStatus(NotificationStatus.SENT);
        record.setSentAt(Instant.now());
        return repository.save(record);
    }

    /**
     * Lists notification records, optionally filtered by recipient.
     */
    public List<NotificationRecord> listNotifications(String recipient) {
        if (recipient != null && !recipient.isBlank()) {
            return repository.findByRecipientOrderBySentAtDesc(recipient);
        }
        return repository.findAllByOrderBySentAtDesc();
    }
}
