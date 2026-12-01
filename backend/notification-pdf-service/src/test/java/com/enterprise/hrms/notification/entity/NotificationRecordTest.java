package com.enterprise.hrms.notification.entity;

import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class NotificationRecordTest {

    @Test
    void gettersAndSettersShouldWork() {
        NotificationRecord record = new NotificationRecord();
        UUID id = UUID.randomUUID();
        Instant now = Instant.now();

        record.setId(id);
        record.setRecipient("alice@enterprise.com");
        record.setChannel(NotificationChannel.EMAIL);
        record.setTemplateCode("OFFER_LETTER");
        record.setSubject("Your Offer Letter");
        record.setStatus(NotificationStatus.SENT);
        record.setSentAt(now);

        assertThat(record.getId()).isEqualTo(id);
        assertThat(record.getRecipient()).isEqualTo("alice@enterprise.com");
        assertThat(record.getChannel()).isEqualTo(NotificationChannel.EMAIL);
        assertThat(record.getTemplateCode()).isEqualTo("OFFER_LETTER");
        assertThat(record.getSubject()).isEqualTo("Your Offer Letter");
        assertThat(record.getStatus()).isEqualTo(NotificationStatus.SENT);
        assertThat(record.getSentAt()).isEqualTo(now);
        assertThat(NotificationChannel.values()).containsExactly(
                NotificationChannel.EMAIL, NotificationChannel.SMS, NotificationChannel.IN_APP);
        assertThat(NotificationStatus.values()).containsExactly(
                NotificationStatus.PENDING, NotificationStatus.SENT, NotificationStatus.FAILED);
    }
}
