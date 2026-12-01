package com.enterprise.hrms.platform.outbox;

import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class IdempotencyGuardTest {

    @Test
    void shouldAcquireNewEventAndRejectDuplicates() {
        ProcessedEventRepository repository = mock(ProcessedEventRepository.class);
        IdempotencyGuard guard = new IdempotencyGuard(repository);
        UUID eventId = UUID.randomUUID();

        when(repository.existsByEventIdAndConsumerGroup(eventId, "audit-group")).thenReturn(false);
        assertThat(guard.tryAcquire(eventId, "audit-group")).isTrue();
        verify(repository).save(any(ProcessedEvent.class));

        clearInvocations(repository);
        when(repository.existsByEventIdAndConsumerGroup(eventId, "audit-group")).thenReturn(true);
        assertThat(guard.tryAcquire(eventId, "audit-group")).isFalse();
        verify(repository, never()).save(any());
    }

    @Test
    void shouldReturnFalseOnConcurrentDuplicateInsert() {
        ProcessedEventRepository repository = mock(ProcessedEventRepository.class);
        IdempotencyGuard guard = new IdempotencyGuard(repository);
        UUID eventId = UUID.randomUUID();

        when(repository.existsByEventIdAndConsumerGroup(eventId, "audit-group")).thenReturn(false);
        when(repository.save(any(ProcessedEvent.class))).thenThrow(new DataIntegrityViolationException("duplicate"));

        assertThat(guard.tryAcquire(eventId, "audit-group")).isFalse();
    }

    @Test
    void shouldRejectNullOrBlankArguments() {
        ProcessedEventRepository repository = mock(ProcessedEventRepository.class);
        IdempotencyGuard guard = new IdempotencyGuard(repository);

        assertThatThrownBy(() -> guard.tryAcquire(null, "group"))
                .isInstanceOf(NullPointerException.class);
        assertThatThrownBy(() -> guard.tryAcquire(UUID.randomUUID(), null))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> guard.tryAcquire(UUID.randomUUID(), "  "))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
