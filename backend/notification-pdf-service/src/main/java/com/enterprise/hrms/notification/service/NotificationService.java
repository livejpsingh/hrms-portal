package com.enterprise.hrms.notification.service;

import com.enterprise.hrms.notification.dto.SendNotificationRequest;
import com.enterprise.hrms.notification.entity.NotificationRecord;
import com.enterprise.hrms.notification.entity.NotificationStatus;
import com.enterprise.hrms.notification.repository.NotificationRecordRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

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

    /**
     * Marks a single notification record as read.
     */
    public NotificationRecord markAsRead(UUID id) {
        NotificationRecord record = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Notification not found: " + id));
        record.setReadFlag(true);
        record.setReadAt(Instant.now());
        return repository.save(record);
    }

    /**
     * Marks all notifications for a recipient (or all records if recipient is blank) as read.
     */
    public int markAllAsRead(String recipient) {
        List<NotificationRecord> records = listNotifications(recipient);
        Instant now = Instant.now();
        int updated = 0;
        for (NotificationRecord record : records) {
            if (!record.isReadFlag()) {
                record.setReadFlag(true);
                record.setReadAt(now);
                updated++;
            }
        }
        repository.saveAll(records);
        return updated;
    }
}
