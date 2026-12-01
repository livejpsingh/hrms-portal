package com.enterprise.hrms.notification.repository;

import com.enterprise.hrms.notification.entity.NotificationRecord;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

/**
 * Spring Data JPA repository for {@link NotificationRecord}.
 */
public interface NotificationRecordRepository extends JpaRepository<NotificationRecord, UUID> {

    List<NotificationRecord> findByRecipientOrderBySentAtDesc(String recipient);

    List<NotificationRecord> findAllByOrderBySentAtDesc();
}
