package com.enterprise.hrms.platform.outbox;

import org.apache.kafka.clients.producer.ProducerRecord;
import org.apache.kafka.common.header.internals.RecordHeader;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.core.KafkaTemplate;

import java.nio.charset.StandardCharsets;
import java.util.Objects;

/**
 * Publishes failed domain event payloads to a {@code <topic>.dlq} dead-letter topic with error metadata.
 */
public class DeadLetterPublisher {

    private static final Logger log = LoggerFactory.getLogger(DeadLetterPublisher.class);
    public static final String DLQ_SUFFIX = ".dlq";
    public static final String DLQ_ERROR_HEADER = "X-DLQ-Error";

    private final KafkaTemplate<String, String> kafkaTemplate;

    public DeadLetterPublisher(KafkaTemplate<String, String> kafkaTemplate) {
        this.kafkaTemplate = Objects.requireNonNull(kafkaTemplate, "kafkaTemplate must not be null");
    }

    /**
     * Sends a failed message payload to the dead-letter topic {@code <topic>.dlq}.
     *
     * @param topic   original Kafka topic name
     * @param payload failed message payload
     * @param error   failure reason
     */
    public void sendToDlq(String topic, String payload, String error) {
        if (topic == null || topic.isBlank()) {
            throw new IllegalArgumentException("topic must not be blank");
        }
        String dlqTopic = topic.endsWith(DLQ_SUFFIX) ? topic : topic + DLQ_SUFFIX;
        String safeError = error == null ? "Unknown error" : error;
        ProducerRecord<String, String> record = new ProducerRecord<>(dlqTopic, payload);
        record.headers().add(new RecordHeader(DLQ_ERROR_HEADER, safeError.getBytes(StandardCharsets.UTF_8)));
        kafkaTemplate.send(record);
        log.warn("Published failed event to DLQ topic={} reason={}", dlqTopic, safeError);
    }

    /**
     * Sends a failed message payload to the dead-letter topic {@code <topic>.dlq} using a {@link Throwable}.
     *
     * @param topic   original Kafka topic name
     * @param payload failed message payload
     * @param error   exception causing the failure
     */
    public void sendToDlq(String topic, String payload, Throwable error) {
        String message = error != null && error.getMessage() != null ? error.getMessage() : "Unexpected error";
        sendToDlq(topic, payload, message);
    }
}
