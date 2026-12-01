package com.enterprise.hrms.platform.outbox;

import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class OutboxEntitiesTest {

    @Test
    void outboxEventShouldSupportAllFieldsAndPrePersist() {
        UUID id = UUID.randomUUID();
        Instant now = Instant.now();
        OutboxEvent full = new OutboxEvent(id, "Employee", "emp-1", "employee.created", "{\"id\":\"emp-1\"}", "trace-1", now, now);
        assertThat(full.getId()).isEqualTo(id);
        assertThat(full.getAggregateType()).isEqualTo("Employee");
        assertThat(full.getAggregateId()).isEqualTo("emp-1");
        assertThat(full.getEventType()).isEqualTo("employee.created");
        assertThat(full.getPayload()).isEqualTo("{\"id\":\"emp-1\"}");
        assertThat(full.getTraceId()).isEqualTo("trace-1");
        assertThat(full.getCreatedAt()).isEqualTo(now);
        assertThat(full.getPublishedAt()).isEqualTo(now);

        OutboxEvent empty = new OutboxEvent();
        empty.setId(id);
        empty.setAggregateType("Payroll");
        empty.setAggregateId("pay-1");
        empty.setEventType("payroll.finalized");
        empty.setPayload("{}");
        empty.setTraceId("trace-2");
        empty.setPublishedAt(now);
        empty.onPrePersist();
        assertThat(empty.getCreatedAt()).isNotNull();

        Instant fixed = Instant.parse("2026-01-01T00:00:00Z");
        empty.setCreatedAt(fixed);
        empty.onPrePersist();
        assertThat(empty.getCreatedAt()).isEqualTo(fixed);
    }

    @Test
    void processedEventShouldSupportAllFields() {
        UUID eventId = UUID.randomUUID();
        Instant now = Instant.now();
        ProcessedEvent event = new ProcessedEvent(eventId, "audit-group", now);
        assertThat(event.getEventId()).isEqualTo(eventId);
        assertThat(event.getConsumerGroup()).isEqualTo("audit-group");
        assertThat(event.getProcessedAt()).isEqualTo(now);

        ProcessedEvent empty = new ProcessedEvent();
        empty.setEventId(eventId);
        empty.setConsumerGroup("payroll-group");
        empty.setProcessedAt(now);
        assertThat(empty.getEventId()).isEqualTo(eventId);
        assertThat(empty.getConsumerGroup()).isEqualTo("payroll-group");
        assertThat(empty.getProcessedAt()).isEqualTo(now);
    }
}
