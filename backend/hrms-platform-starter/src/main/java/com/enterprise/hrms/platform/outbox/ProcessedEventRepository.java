package com.enterprise.hrms.platform.outbox;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

/**
 * Spring Data JPA repository for {@link ProcessedEvent} idempotency records.
 */
public interface ProcessedEventRepository extends JpaRepository<ProcessedEvent, UUID> {

    /**
     * Checks whether an event has already been processed by the given consumer group.
     *
     * @param eventId       unique event identifier
     * @param consumerGroup Kafka consumer group name
     * @return {@code true} if already processed
     */
    boolean existsByEventIdAndConsumerGroup(UUID eventId, String consumerGroup);
}
