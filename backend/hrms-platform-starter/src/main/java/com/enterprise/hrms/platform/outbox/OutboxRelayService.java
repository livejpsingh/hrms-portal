package com.enterprise.hrms.platform.outbox;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

/**
 * Polls unpublished {@link OutboxEvent} rows and relays them reliably to Kafka.
 */
public class OutboxRelayService {

    private static final Logger log = LoggerFactory.getLogger(OutboxRelayService.class);
    private static final long SEND_TIMEOUT_SECONDS = 10L;

    private final OutboxEventRepository outboxEventRepository;
    private final KafkaTemplate<String, String> kafkaTemplate;
    private final IdempotencyGuard idempotencyGuard;
    private final DeadLetterPublisher deadLetterPublisher;

    public OutboxRelayService(
            OutboxEventRepository outboxEventRepository,
            KafkaTemplate<String, String> kafkaTemplate,
            IdempotencyGuard idempotencyGuard,
            DeadLetterPublisher deadLetterPublisher
    ) {
        this.outboxEventRepository = Objects.requireNonNull(outboxEventRepository, "outboxEventRepository must not be null");
        this.kafkaTemplate = Objects.requireNonNull(kafkaTemplate, "kafkaTemplate must not be null");
        this.idempotencyGuard = Objects.requireNonNull(idempotencyGuard, "idempotencyGuard must not be null");
        this.deadLetterPublisher = Objects.requireNonNull(deadLetterPublisher, "deadLetterPublisher must not be null");
    }

    /**
     * Polls unpublished outbox events and publishes each to Kafka, marking {@code publishedAt} on success
     * or routing failures to the dead-letter topic.
     *
     * @return number of events successfully published in this poll cycle
     */
    @Scheduled(fixedDelayString = "${hrms.platform.outbox.poll-interval-ms:5000}")
    @Transactional
    public int relayPendingEvents() {
        List<OutboxEvent> pending = outboxEventRepository.findTop100ByPublishedAtIsNullOrderByCreatedAtAsc();
        int publishedCount = 0;
        for (OutboxEvent event : pending) {
            String topic = resolveTopic(event);
            try {
                kafkaTemplate.send(topic, event.getAggregateId(), event.getPayload())
                        .get(SEND_TIMEOUT_SECONDS, TimeUnit.SECONDS);
                event.setPublishedAt(Instant.now());
                outboxEventRepository.save(event);
                publishedCount++;
            } catch (Exception ex) {
                log.error("Failed to relay outbox event id={} topic={}", event.getId(), topic, ex);
                deadLetterPublisher.sendToDlq(topic, event.getPayload(), ex);
            }
        }
        return publishedCount;
    }

    /**
     * Delegates idempotency acquisition to {@link IdempotencyGuard#tryAcquire(UUID, String)}.
     *
     * @param eventId       unique event identifier
     * @param consumerGroup consumer group identifier
     * @return {@code true} if acquired for processing
     */
    public boolean tryAcquire(UUID eventId, String consumerGroup) {
        return idempotencyGuard.tryAcquire(eventId, consumerGroup);
    }

    static String resolveTopic(OutboxEvent event) {
        String eventType = event.getEventType();
        if (eventType != null && eventType.contains(".")) {
            return eventType;
        }
        String aggregate = event.getAggregateType() == null
                ? "domain"
                : event.getAggregateType().toLowerCase(Locale.ROOT);
        return "hrms." + aggregate + "." + eventType;
    }
}
