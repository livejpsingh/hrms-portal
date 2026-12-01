package com.enterprise.hrms.platform;

import com.enterprise.hrms.platform.crypto.PiiCryptoService;
import com.enterprise.hrms.platform.outbox.DeadLetterPublisher;
import com.enterprise.hrms.platform.outbox.IdempotencyGuard;
import com.enterprise.hrms.platform.outbox.OutboxEventRepository;
import com.enterprise.hrms.platform.outbox.OutboxRelayService;
import com.enterprise.hrms.platform.outbox.ProcessedEventRepository;
import com.enterprise.hrms.platform.tracing.TraceMdcFilter;
import org.junit.jupiter.api.Test;
import org.springframework.kafka.core.KafkaTemplate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;

class HrmsPlatformAutoConfigurationTest {

    @SuppressWarnings("unchecked")
    @Test
    void shouldCreatePlatformBeansAndBindProperties() {
        HrmsPlatformProperties properties = new HrmsPlatformProperties();
        HrmsPlatformProperties.OutboxProperties outboxProps = new HrmsPlatformProperties.OutboxProperties();
        outboxProps.setEnabled(false);
        outboxProps.setPollIntervalMs(2500L);
        properties.setOutbox(outboxProps);

        HrmsPlatformProperties.CryptoProperties cryptoProps = new HrmsPlatformProperties.CryptoProperties();
        cryptoProps.setPiiKey("custom-vault-key-1234567890");
        properties.setCrypto(cryptoProps);

        assertThat(properties.getOutbox().isEnabled()).isFalse();
        assertThat(properties.getOutbox().getPollIntervalMs()).isEqualTo(2500L);
        assertThat(properties.getCrypto().getPiiKey()).isEqualTo("custom-vault-key-1234567890");

        HrmsPlatformAutoConfiguration config = new HrmsPlatformAutoConfiguration();
        PiiCryptoService cryptoService = config.piiCryptoService(properties);
        TraceMdcFilter traceMdcFilter = config.traceMdcFilter();

        ProcessedEventRepository processedRepo = mock(ProcessedEventRepository.class);
        OutboxEventRepository outboxRepo = mock(OutboxEventRepository.class);
        KafkaTemplate<String, String> kafkaTemplate = mock(KafkaTemplate.class);

        IdempotencyGuard guard = config.idempotencyGuard(processedRepo);
        DeadLetterPublisher dlq = config.deadLetterPublisher(kafkaTemplate);
        OutboxRelayService relayService = config.outboxRelayService(outboxRepo, kafkaTemplate, guard, dlq);

        assertThat(cryptoService).isNotNull();
        assertThat(traceMdcFilter).isNotNull();
        assertThat(guard).isNotNull();
        assertThat(dlq).isNotNull();
        assertThat(relayService).isNotNull();
    }
}
