package com.enterprise.hrms.platform.outbox;

import org.junit.jupiter.api.Test;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.support.SendResult;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class OutboxRelayServiceTest {

    @SuppressWarnings("unchecked")
    @Test
    void shouldRelayPendingEventsAndRouteFailuresToDlq() {
        OutboxEventRepository outboxRepo = mock(OutboxEventRepository.class);
        KafkaTemplate<String, String> kafkaTemplate = mock(KafkaTemplate.class);
        IdempotencyGuard guard = mock(IdempotencyGuard.class);
        DeadLetterPublisher dlq = mock(DeadLetterPublisher.class);

        OutboxRelayService service = new OutboxRelayService(outboxRepo, kafkaTemplate, guard, dlq);

        OutboxEvent okEvent = new OutboxEvent(
                UUID.randomUUID(), "Employee", "emp-1", "hrms.employee.created", "{\"id\":\"emp-1\"}", "trace-1", Instant.now(), null);
        OutboxEvent failEvent = new OutboxEvent(
                UUID.randomUUID(), "Payroll", "pay-1", "finalized", "{\"id\":\"pay-1\"}", "trace-2", Instant.now(), null);
        OutboxEvent noAggEvent = new OutboxEvent(
                UUID.randomUUID(), null, "x-1", "ping", "{}", "trace-3", Instant.now(), null);

        when(outboxRepo.findTop100ByPublishedAtIsNullOrderByCreatedAtAsc())
                .thenReturn(List.of(okEvent, failEvent, noAggEvent));

        CompletableFuture<SendResult<String, String>> successFuture = CompletableFuture.completedFuture(mock(SendResult.class));
        CompletableFuture<SendResult<String, String>> failedFuture = new CompletableFuture<>();
        failedFuture.completeExceptionally(new RuntimeException("Kafka down"));

        when(kafkaTemplate.send("hrms.employee.created", "emp-1", "{\"id\":\"emp-1\"}")).thenReturn(successFuture);
        when(kafkaTemplate.send("hrms.payroll.finalized", "pay-1", "{\"id\":\"pay-1\"}")).thenReturn(failedFuture);
        when(kafkaTemplate.send("hrms.domain.ping", "x-1", "{}")).thenReturn(successFuture);

        int count = service.relayPendingEvents();

        assertThat(count).isEqualTo(2);
        assertThat(okEvent.getPublishedAt()).isNotNull();
        assertThat(failEvent.getPublishedAt()).isNull();
        assertThat(noAggEvent.getPublishedAt()).isNotNull();

        verify(outboxRepo).save(okEvent);
        verify(outboxRepo, never()).save(failEvent);
        verify(outboxRepo).save(noAggEvent);
        verify(dlq).sendToDlq(eq("hrms.payroll.finalized"), eq("{\"id\":\"pay-1\"}"), any(Throwable.class));

        UUID eventId = UUID.randomUUID();
        when(guard.tryAcquire(eventId, "group-a")).thenReturn(true);
        assertThat(service.tryAcquire(eventId, "group-a")).isTrue();
    }
}
