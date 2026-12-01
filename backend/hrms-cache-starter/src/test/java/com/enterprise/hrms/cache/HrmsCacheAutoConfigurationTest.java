package com.enterprise.hrms.cache;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.github.benmanes.caffeine.cache.Cache;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.data.redis.connection.DefaultMessage;
import org.springframework.data.redis.connection.MessageListener;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.listener.RedisMessageListenerContainer;

import java.nio.charset.StandardCharsets;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class HrmsCacheAutoConfigurationTest {

    @SuppressWarnings("unchecked")
    @Test
    void shouldCreateAllBeansAndHandleInvalidationMessages() {
        HrmsCacheAutoConfiguration config = new HrmsCacheAutoConfiguration();
        HrmsCacheProperties properties = new HrmsCacheProperties();
        RedisConnectionFactory connectionFactory = mock(RedisConnectionFactory.class);

        ObjectProvider<ObjectMapper> mapperProvider = mock(ObjectProvider.class);
        when(mapperProvider.getIfAvailable(org.mockito.ArgumentMatchers.any())).thenReturn(new ObjectMapper());

        RedisTemplate<String, Object> template = config.hrmsCacheRedisTemplate(connectionFactory, mapperProvider);
        assertThat(template.getConnectionFactory()).isSameAs(connectionFactory);

        Cache<String, Object> l1 = config.hrmsL1CaffeineCache(properties);
        assertThat(l1).isNotNull();

        ObjectProvider<Cache<String, Object>> l1Provider = mock(ObjectProvider.class);
        when(l1Provider.getIfAvailable()).thenReturn(l1);

        HrmsCacheClient client = config.hrmsCacheClient(properties, template, l1Provider, mapperProvider);
        assertThat(client).isNotNull();

        HrmsCacheClient mockClient = mock(HrmsCacheClient.class);
        RedisMessageListenerContainer container = config.hrmsCacheInvalidationListenerContainer(
                connectionFactory, mockClient, properties);
        assertThat(container).isNotNull();

        MessageListener listener = config.createInvalidationListener(mockClient);
        listener.onMessage(new DefaultMessage("ch".getBytes(StandardCharsets.UTF_8), "  ".getBytes(StandardCharsets.UTF_8)), null);
        listener.onMessage(new DefaultMessage("ch".getBytes(StandardCharsets.UTF_8), "hrms:prod:emp:1".getBytes(StandardCharsets.UTF_8)), null);
        listener.onMessage(new DefaultMessage("ch".getBytes(StandardCharsets.UTF_8), "hrms:prod:emp:*".getBytes(StandardCharsets.UTF_8)), null);

        verify(mockClient).evictLocal("hrms:prod:emp:1");
        verify(mockClient).evictLocalByPattern("hrms:prod:emp:*");
    }
}
