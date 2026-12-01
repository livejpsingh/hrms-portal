package com.enterprise.hrms.platform;

import com.enterprise.hrms.platform.crypto.PiiCryptoService;
import com.enterprise.hrms.platform.outbox.DeadLetterPublisher;
import com.enterprise.hrms.platform.outbox.IdempotencyGuard;
import com.enterprise.hrms.platform.outbox.OutboxEventRepository;
import com.enterprise.hrms.platform.outbox.OutboxRelayService;
import com.enterprise.hrms.platform.outbox.ProcessedEventRepository;
import com.enterprise.hrms.platform.tracing.TraceMdcFilter;
import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.boot.autoconfigure.condition.ConditionalOnBean;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Spring Boot auto-configuration for HRMS shared platform capabilities
 * (Transactional Outbox, Idempotency, DLQ, PII Encryption, and Trace MDC).
 */
@AutoConfiguration
@EnableScheduling
@EnableConfigurationProperties(HrmsPlatformProperties.class)
public class HrmsPlatformAutoConfiguration {

    @Bean
    @ConditionalOnMissingBean
    public PiiCryptoService piiCryptoService(HrmsPlatformProperties properties) {
        return new PiiCryptoService(properties.getCrypto().getPiiKey());
    }

    @Bean
    @ConditionalOnMissingBean
    public TraceMdcFilter traceMdcFilter() {
        return new TraceMdcFilter();
    }

    @Bean
    @ConditionalOnMissingBean
    @ConditionalOnBean(ProcessedEventRepository.class)
    public IdempotencyGuard idempotencyGuard(ProcessedEventRepository processedEventRepository) {
        return new IdempotencyGuard(processedEventRepository);
    }

    @Bean
    @ConditionalOnMissingBean
    @ConditionalOnBean(KafkaTemplate.class)
    public DeadLetterPublisher deadLetterPublisher(KafkaTemplate<String, String> kafkaTemplate) {
        return new DeadLetterPublisher(kafkaTemplate);
    }

    @Bean
    @ConditionalOnMissingBean
    @ConditionalOnBean({OutboxEventRepository.class, KafkaTemplate.class, IdempotencyGuard.class, DeadLetterPublisher.class})
    @ConditionalOnProperty(prefix = "hrms.platform.outbox", name = "enabled", havingValue = "true", matchIfMissing = true)
    public OutboxRelayService outboxRelayService(
            OutboxEventRepository outboxEventRepository,
            KafkaTemplate<String, String> kafkaTemplate,
            IdempotencyGuard idempotencyGuard,
            DeadLetterPublisher deadLetterPublisher
    ) {
        return new OutboxRelayService(outboxEventRepository, kafkaTemplate, idempotencyGuard, deadLetterPublisher);
    }
}
