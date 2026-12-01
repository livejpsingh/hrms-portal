package com.enterprise.hrms.platform.outbox;

import org.apache.kafka.clients.producer.ProducerRecord;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.kafka.core.KafkaTemplate;

import java.nio.charset.StandardCharsets;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

class DeadLetterPublisherTest {

    @SuppressWarnings("unchecked")
    @Test
    void shouldSendToDlqWithErrorHeader() {
        KafkaTemplate<String, String> kafkaTemplate = mock(KafkaTemplate.class);
        DeadLetterPublisher publisher = new DeadLetterPublisher(kafkaTemplate);

        publisher.sendToDlq("hrms.employee.created", "{\"id\":1}", "Broker unavailable");
        publisher.sendToDlq("hrms.employee.created.dlq", "{\"id\":2}", (String) null);
        publisher.sendToDlq("hrms.payroll.run", "{\"id\":3}", new RuntimeException("Serialization failed"));
        publisher.sendToDlq("hrms.payroll.run", "{\"id\":4}", new RuntimeException());

        ArgumentCaptor<ProducerRecord<String, String>> captor = ArgumentCaptor.forClass(ProducerRecord.class);
        verify(kafkaTemplate, times(4)).send(captor.capture());

        ProducerRecord<String, String> first = captor.getAllValues().get(0);
        assertThat(first.topic()).isEqualTo("hrms.employee.created.dlq");
        assertThat(first.value()).isEqualTo("{\"id\":1}");
        assertThat(new String(first.headers().lastHeader(DeadLetterPublisher.DLQ_ERROR_HEADER).value(), StandardCharsets.UTF_8))
                .isEqualTo("Broker unavailable");

        ProducerRecord<String, String> second = captor.getAllValues().get(1);
        assertThat(second.topic()).isEqualTo("hrms.employee.created.dlq");
        assertThat(new String(second.headers().lastHeader(DeadLetterPublisher.DLQ_ERROR_HEADER).value(), StandardCharsets.UTF_8))
                .isEqualTo("Unknown error");

        ProducerRecord<String, String> third = captor.getAllValues().get(2);
        assertThat(new String(third.headers().lastHeader(DeadLetterPublisher.DLQ_ERROR_HEADER).value(), StandardCharsets.UTF_8))
                .isEqualTo("Serialization failed");

        ProducerRecord<String, String> fourth = captor.getAllValues().get(3);
        assertThat(new String(fourth.headers().lastHeader(DeadLetterPublisher.DLQ_ERROR_HEADER).value(), StandardCharsets.UTF_8))
                .isEqualTo("Unexpected error");
    }

    @SuppressWarnings("unchecked")
    @Test
    void shouldRejectBlankTopic() {
        KafkaTemplate<String, String> kafkaTemplate = mock(KafkaTemplate.class);
        DeadLetterPublisher publisher = new DeadLetterPublisher(kafkaTemplate);

        assertThatThrownBy(() -> publisher.sendToDlq(null, "{}", "err"))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> publisher.sendToDlq(" ", "{}", "err"))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
