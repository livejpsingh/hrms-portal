package com.enterprise.hrms.notification.config;

import com.enterprise.hrms.notification.entity.NotificationChannel;
import com.enterprise.hrms.notification.entity.NotificationRecord;
import com.enterprise.hrms.notification.entity.NotificationStatus;
import com.enterprise.hrms.notification.repository.NotificationRecordRepository;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

/**
 * Idempotently seeds initial unread IN_APP notifications for default portal users.
 */
@Component
public class NotificationDataSeeder implements ApplicationRunner {

    private final NotificationRecordRepository repository;

    public NotificationDataSeeder(NotificationRecordRepository repository) {
        this.repository = repository;
    }

    @Override
    public void run(ApplicationArguments args) {
        Instant now = Instant.now();

        if (repository.findByRecipientOrderBySentAtDesc("admin@hrms.local").isEmpty()) {
            saveNotification(
                    "admin@hrms.local",
                    "RISK_QUEUE_PENDING",
                    "2 pre-onboarding risk cases (APP-2026-001, APP-2026-002) require 4-eyes checker review.",
                    now.minus(15, ChronoUnit.MINUTES)
            );
            saveNotification(
                    "admin@hrms.local",
                    "FNF_APPROVAL_PENDING",
                    "FnF settlement cases OFF-401 and OFF-402 are awaiting checker sign-off.",
                    now.minus(45, ChronoUnit.MINUTES)
            );
        }

        if (repository.findByRecipientOrderBySentAtDesc("employee@hrms.local").isEmpty()) {
            saveNotification(
                    "employee@hrms.local",
                    "PAYSLIP_PUBLISHED",
                    "Your November 2026 payslip (PAY-202611-3088) is ready for download.",
                    now.minus(20, ChronoUnit.MINUTES)
            );
            saveNotification(
                    "employee@hrms.local",
                    "ONBOARDING_DOCS_READY",
                    "Your onboarding documents (DOC-OFF-88, DOC-APT-88, DOC-NDA-88) are available in WORM vault.",
                    now.minus(60, ChronoUnit.MINUTES)
            );
        }
    }

    private void saveNotification(String recipient, String templateCode, String subject, Instant sentAt) {
        NotificationRecord record = new NotificationRecord();
        record.setRecipient(recipient);
        record.setChannel(NotificationChannel.IN_APP);
        record.setTemplateCode(templateCode);
        record.setSubject(subject);
        record.setStatus(NotificationStatus.SENT);
        record.setSentAt(sentAt);
        record.setReadFlag(false);
        repository.save(record);
    }
}
