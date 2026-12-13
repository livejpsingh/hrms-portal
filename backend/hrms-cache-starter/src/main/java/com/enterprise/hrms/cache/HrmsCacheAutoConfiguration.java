package com.enterprise.hrms.cache;

import com.fasterxml.jackson.annotation.JsonTypeInfo;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.jsontype.impl.LaissezFaireSubTypeValidator;
import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.boot.autoconfigure.condition.ConditionalOnBean;
import org.springframework.boot.autoconfigure.condition.ConditionalOnClass;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.data.redis.connection.MessageListener;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.listener.ChannelTopic;
import org.springframework.data.redis.listener.RedisMessageListenerContainer;
import org.springframework.data.redis.serializer.GenericJackson2JsonRedisSerializer;
import org.springframework.data.redis.serializer.StringRedisSerializer;

import java.nio.charset.StandardCharsets;
import java.time.Duration;

/**
 * Spring Boot auto-configuration for the HRMS distributed L1 (Caffeine) + L2 (Redis) cache starter.
 */
@AutoConfiguration(afterName = {
        "org.springframework.boot.autoconfigure.data.redis.RedisAutoConfiguration",
        "org.springframework.boot.data.redis.autoconfigure.DataRedisAutoConfiguration"
})
@ConditionalOnClass(RedisConnectionFactory.class)
@ConditionalOnProperty(prefix = "hrms.cache", name = "enabled", havingValue = "true", matchIfMissing = true)
@EnableConfigurationProperties(HrmsCacheProperties.class)
public class HrmsCacheAutoConfiguration {

    private static final Logger log = LoggerFactory.getLogger(HrmsCacheAutoConfiguration.class);

    @Bean(name = "hrmsCacheRedisTemplate")
    @ConditionalOnMissingBean(name = "hrmsCacheRedisTemplate")
    public RedisTemplate<String, Object> hrmsCacheRedisTemplate(
            RedisConnectionFactory connectionFactory,
            ObjectProvider<ObjectMapper> objectMapperProvider
    ) {
        ObjectMapper mapper = objectMapperProvider.getIfAvailable(ObjectMapper::new).copy();
        mapper.activateDefaultTyping(
                LaissezFaireSubTypeValidator.instance,
                ObjectMapper.DefaultTyping.NON_FINAL,
                JsonTypeInfo.As.PROPERTY
        );

        RedisTemplate<String, Object> template = new RedisTemplate<>();
        template.setConnectionFactory(connectionFactory);

        StringRedisSerializer keySerializer = new StringRedisSerializer();
        GenericJackson2JsonRedisSerializer valueSerializer = new GenericJackson2JsonRedisSerializer(mapper);

        template.setKeySerializer(keySerializer);
        template.setHashKeySerializer(keySerializer);
        template.setValueSerializer(valueSerializer);
        template.setHashValueSerializer(valueSerializer);
        template.afterPropertiesSet();
        return template;
    }

    @Bean(name = "hrmsL1CaffeineCache")
    @ConditionalOnMissingBean(name = "hrmsL1CaffeineCache")
    @ConditionalOnProperty(prefix = "hrms.cache.l1", name = "enabled", havingValue = "true", matchIfMissing = true)
    public Cache<String, Object> hrmsL1CaffeineCache(HrmsCacheProperties properties) {
        HrmsCacheProperties.L1Properties l1 = properties.getL1();
        return Caffeine.newBuilder()
                .maximumSize(Math.max(100L, l1.getMaxEntries()))
                .expireAfterWrite(Duration.ofSeconds(Math.max(1L, l1.getTtlSeconds())))
                .recordStats()
                .build();
    }

    @Bean
    @ConditionalOnMissingBean
    @ConditionalOnBean(name = "hrmsCacheRedisTemplate")
    public HrmsCacheClient hrmsCacheClient(
            HrmsCacheProperties properties,
            @Qualifier("hrmsCacheRedisTemplate") RedisTemplate<String, Object> redisTemplate,
            @Qualifier("hrmsL1CaffeineCache") ObjectProvider<Cache<String, Object>> l1CacheProvider,
            ObjectProvider<ObjectMapper> objectMapperProvider
    ) {
        return new HrmsCacheClient(
                properties,
                redisTemplate,
                l1CacheProvider.getIfAvailable(),
                objectMapperProvider.getIfAvailable(ObjectMapper::new)
        );
    }

    @Bean(name = "hrmsCacheInvalidationListenerContainer")
    @ConditionalOnBean(HrmsCacheClient.class)
    public RedisMessageListenerContainer hrmsCacheInvalidationListenerContainer(
            RedisConnectionFactory connectionFactory,
            HrmsCacheClient cacheClient,
            HrmsCacheProperties properties
    ) {
        RedisMessageListenerContainer container = new RedisMessageListenerContainer();
        container.setConnectionFactory(connectionFactory);

        MessageListener listener = createInvalidationListener(cacheClient);
        container.addMessageListener(listener, new ChannelTopic(properties.getInvalidationChannel()));
        return container;
    }

    MessageListener createInvalidationListener(HrmsCacheClient cacheClient) {
        return (message, pattern) -> {
            String target = new String(message.getBody(), StandardCharsets.UTF_8).trim();
            if (target.isEmpty()) {
                return;
            }
            log.debug("Received L1 cache invalidation event for [{}]", target);
            if (target.contains("*")) {
                cacheClient.evictLocalByPattern(target);
            } else {
                cacheClient.evictLocal(target);
            }
        };
    }
}
