package com.enterprise.hrms.platform.outbox;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

/**
 * Guarantees idempotent event consumption by recording processed event IDs per consumer group.
 */
public class IdempotencyGuard {

    private final ProcessedEventRepository processedEventRepository;

    public IdempotencyGuard(ProcessedEventRepository processedEventRepository) {
        this.processedEventRepository = Objects.requireNonNull(processedEventRepository, "processedEventRepository must not be null");
    }

    /**
     * Attempts to claim processing rights for an event within a consumer group.
     *
     * @param eventId       unique event identifier
     * @param consumerGroup Kafka consumer group identifier
     * @return {@code true} if this caller acquired the event for processing; {@code false} if already processed
     */
    @Transactional
    public boolean tryAcquire(UUID eventId, String consumerGroup) {
        Objects.requireNonNull(eventId, "eventId must not be null");
        if (consumerGroup == null || consumerGroup.isBlank()) {
            throw new IllegalArgumentException("consumerGroup must not be blank");
        }
        if (processedEventRepository.existsByEventIdAndConsumerGroup(eventId, consumerGroup)) {
            return false;
        }
        try {
            processedEventRepository.save(new ProcessedEvent(eventId, consumerGroup, Instant.now()));
            return true;
        } catch (DataIntegrityViolationException ex) {
            return false;
        }
    }
}
