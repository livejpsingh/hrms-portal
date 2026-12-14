package com.enterprise.hrms.notification.config;

import com.enterprise.hrms.notification.entity.NotificationChannel;
import com.enterprise.hrms.notification.entity.NotificationRecord;
import com.enterprise.hrms.notification.entity.NotificationStatus;
import com.enterprise.hrms.notification.repository.NotificationRecordRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class NotificationDataSeederTest {
    @Test
    void skipsExistingInboxAndCreatesOnlyTheMissingEmployeeMessages() {
        var records = mock(NotificationRecordRepository.class);
        when(records.findByRecipientOrderBySentAtDesc("admin@hrms.local"))
                .thenReturn(List.of(new NotificationRecord()));

        new NotificationDataSeeder(records).run(null);

        var saved = ArgumentCaptor.forClass(NotificationRecord.class);
        verify(records, times(2)).save(saved.capture());
        assertThat(saved.getAllValues()).allSatisfy(message -> {
            assertThat(message.getRecipient()).isEqualTo("employee@hrms.local");
            assertThat(message.getChannel()).isEqualTo(NotificationChannel.IN_APP);
            assertThat(message.getStatus()).isEqualTo(NotificationStatus.SENT);
        });
    }
}
