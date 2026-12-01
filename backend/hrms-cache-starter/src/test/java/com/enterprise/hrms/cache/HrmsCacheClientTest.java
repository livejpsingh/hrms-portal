package com.enterprise.hrms.cache;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.core.ValueOperations;

import java.time.Duration;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class HrmsCacheClientTest {

    private HrmsCacheProperties properties;
    private RedisTemplate<String, Object> redisTemplate;
    private ValueOperations<String, Object> valueOps;
    private Cache<String, Object> l1Cache;
    private HrmsCacheClient client;

    @SuppressWarnings("unchecked")
    @BeforeEach
    void setUp() {
        properties = new HrmsCacheProperties();
        properties.setEnvironment("prod");
        properties.setServiceName("employee-service");
        redisTemplate = mock(RedisTemplate.class);
        valueOps = mock(ValueOperations.class);
        when(redisTemplate.opsForValue()).thenReturn(valueOps);
        l1Cache = Caffeine.newBuilder().maximumSize(100).build();
        client = new HrmsCacheClient(properties, redisTemplate, l1Cache, new ObjectMapper());
    }

    @Test
    void buildKeyShouldNormalizeAndValidateSegments() {
        assertThat(client.buildKey("emp-profile", "tcs-in", "EMP1001"))
                .isEqualTo("hrms:prod:employee-service:emp-profile:tcs-in:EMP1001");
        assertThat(client.buildKey("emp-profile", " ", "EMP1001"))
                .isEqualTo("hrms:prod:employee-service:emp-profile:default:EMP1001");
        assertThatThrownBy(() -> client.buildKey(" ", "tcs", "k1"))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> client.buildKey("ns", "tcs", ""))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void getOrLoadShouldReturnFromL1HitAndL2Hit() {
        String key = client.buildKey("emp", "tcs", "E1");
        l1Cache.put(key, "Alice");
        assertThat(client.getOrLoad("emp", "tcs", "E1", String.class, () -> "DB")).isEqualTo("Alice");
        verify(valueOps, never()).get(anyString());

        l1Cache.invalidateAll();
        when(valueOps.get(key)).thenReturn(Map.of("name", "Bob"));
        SampleDto dto = client.getOrLoad("emp", "tcs", "E1", SampleDto.class, () -> null);
        assertThat(dto.name()).isEqualTo("Bob");
        assertThat(l1Cache.getIfPresent(key)).isNotNull();
    }

    @Test
    void getOrLoadShouldHandleDistributedLockLoaderAndNullSentinel() {
        String key = client.buildKey("emp", "tcs", "E2");
        when(valueOps.get(key)).thenReturn(null);
        when(valueOps.setIfAbsent(eq("hrms:lock:" + key), anyString(), any(Duration.class))).thenReturn(true);

        AtomicInteger calls = new AtomicInteger();
        String loaded = client.getOrLoad("emp", "tcs", "E2", String.class, () -> {
            calls.incrementAndGet();
            return "LoadedFromDB";
        });
        assertThat(loaded).isEqualTo("LoadedFromDB");
        assertThat(calls.get()).isEqualTo(1);
        verify(valueOps).set(eq(key), eq("LoadedFromDB"), any(Duration.class));

        // Null-sentinel path
        l1Cache.invalidateAll();
        String nullKey = client.buildKey("emp", "tcs", "MISSING");
        when(valueOps.get(nullKey)).thenReturn(null);
        when(valueOps.setIfAbsent(eq("hrms:lock:" + nullKey), anyString(), any(Duration.class))).thenReturn(true);
        assertThat(client.getOrLoad("emp", "tcs", "MISSING", String.class, () -> null)).isNull();
        assertThat(l1Cache.getIfPresent(nullKey)).isEqualTo(HrmsCacheClient.NULL_SENTINEL);
        assertThat(client.getOrLoad("emp", "tcs", "MISSING", String.class, () -> "SHOULD_NOT_RUN")).isNull();
    }

    @Test
    void getOrLoadShouldHandleLockContentionAndRedisExceptions() {
        String key = client.buildKey("emp", "tcs", "E3");
        when(valueOps.get(key)).thenReturn(null, null, "FromWinnerPod");
        when(valueOps.setIfAbsent(eq("hrms:lock:" + key), anyString(), any(Duration.class))).thenReturn(false);
        assertThat(client.getOrLoad("emp", "tcs", "E3", String.class, () -> "Fallback")).isEqualTo("FromWinnerPod");

        // Fallback when lock holder didn't populate L2
        l1Cache.invalidateAll();
        String key4 = client.buildKey("emp", "tcs", "E4");
        when(valueOps.get(key4)).thenReturn(null);
        when(valueOps.setIfAbsent(eq("hrms:lock:" + key4), anyString(), any(Duration.class)))
                .thenThrow(new RuntimeException("Redis down"));
        assertThat(client.getOrLoad("emp", "tcs", "E4", String.class, Duration.ofSeconds(10), () -> "FallbackVal"))
                .isEqualTo("FallbackVal");
    }

    @Test
    void putEvictAndJitterShouldWorkIncludingNullL1AndRedisFailures() {
        client.put("emp", "tcs", "E5", null, null);
        client.put("emp", "tcs", "E6", "Val6", Duration.ofSeconds(100));
        assertThat(l1Cache.getIfPresent(client.buildKey("emp", "tcs", "E6"))).isEqualTo("Val6");

        client.evict("emp", "tcs", "E6");
        assertThat(l1Cache.getIfPresent(client.buildKey("emp", "tcs", "E6"))).isNull();

        client.put("emp", "tcs", "E7", "Val7", Duration.ofSeconds(100));
        client.evictLocalByPattern("hrms:prod:employee-service:emp:*");
        assertThat(l1Cache.getIfPresent(client.buildKey("emp", "tcs", "E7"))).isNull();

        client.put("emp", "tcs", "E8", "Val8", Duration.ofSeconds(100));
        client.evictLocalByPattern("*");
        assertThat(l1Cache.estimatedSize()).isZero();
        client.evictLocalByPattern("");
        client.evictLocal("");

        // Zero jitter & 1s TTL branch
        properties.setJitterPercent(0.0d);
        assertThat(client.applyJitter(Duration.ofSeconds(10))).isEqualTo(Duration.ofSeconds(10));

        // Redis delete/read/write failure branches + null L1 cache
        doThrow(new RuntimeException("del fail")).when(redisTemplate).delete(anyString());
        doThrow(new RuntimeException("set fail")).when(valueOps).set(anyString(), any(), any(Duration.class));
        when(valueOps.get(anyString())).thenThrow(new RuntimeException("get fail"));

        HrmsCacheClient noL1Client = new HrmsCacheClient(properties, redisTemplate, null, new ObjectMapper());
        noL1Client.evict("emp", "tcs", "E9");
        noL1Client.evictLocal("x");
        noL1Client.evictLocalByPattern("*");
        assertThat(noL1Client.getOrLoad("emp", "tcs", "E9", String.class, () -> "Direct")).isEqualTo("Direct");
    }

    @Test
    void shouldCoverDoubleCheckRechecksInterruptAndUnlockFailure() {
        // 1. Recheck L1 hit inside local lock (populate L1 during first L2 read)
        String keyL1 = client.buildKey("emp", "tcs", "R1");
        when(valueOps.get(keyL1)).thenAnswer(inv -> {
            l1Cache.put(keyL1, "FromRecheckL1");
            return null;
        });
        assertThat(client.getOrLoad("emp", "tcs", "R1", String.class, () -> "DB")).isEqualTo("FromRecheckL1");

        // 2. Recheck L2 hit inside local lock (first get null, second get non-null)
        String keyL2 = client.buildKey("emp", "tcs", "R2");
        when(valueOps.get(keyL2)).thenReturn(null, "FromRecheckL2");
        assertThat(client.getOrLoad("emp", "tcs", "R2", String.class, () -> "DB")).isEqualTo("FromRecheckL2");

        // 3. Recheck L2 hit inside distributed lock + unlock failure
        String keyDLock = client.buildKey("emp", "tcs", "R3");
        when(valueOps.get(keyDLock)).thenReturn(null, null, "FromDistLockRecheck");
        when(valueOps.setIfAbsent(eq("hrms:lock:" + keyDLock), anyString(), any(Duration.class))).thenReturn(true);
        doThrow(new RuntimeException("unlock fail")).when(redisTemplate).execute(any(), any(), any());
        assertThat(client.getOrLoad("emp", "tcs", "R3", String.class, () -> "DB")).isEqualTo("FromDistLockRecheck");

        // 4. InterruptedException during lock-contention sleep
        String keyInt = client.buildKey("emp", "tcs", "R4");
        when(valueOps.get(keyInt)).thenReturn(null);
        when(valueOps.setIfAbsent(eq("hrms:lock:" + keyInt), anyString(), any(Duration.class))).thenReturn(false);
        Thread.currentThread().interrupt();
        try {
            assertThat(client.getOrLoad("emp", "tcs", "R4", String.class, () -> "AfterInterrupt")).isEqualTo("AfterInterrupt");
        } finally {
            Thread.interrupted(); // clear interrupt flag
        }
    }

    public record SampleDto(String name) {
    }
}
