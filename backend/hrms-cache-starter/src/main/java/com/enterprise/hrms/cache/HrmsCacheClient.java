package com.enterprise.hrms.cache;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.github.benmanes.caffeine.cache.Cache;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.util.StringUtils;

import java.time.Duration;
import java.util.Collections;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ThreadLocalRandom;
import java.util.concurrent.locks.ReentrantLock;
import java.util.function.Supplier;

/**
 * Unified L1 (Caffeine) + L2 (Redis) cache client implementing:
 * <ul>
 *     <li>Deterministic keys: {@code hrms:{env}:{service}:{namespace}:{tenantId}:{key}}</li>
 *     <li>Single-flight stampede protection (local ReentrantLock + Redis SET NX PX)</li>
 *     <li>TTL jitter (+/-10% default) to prevent thundering herd expiration</li>
 *     <li>Null-sentinel caching to prevent cache penetration</li>
 * </ul>
 */
public class HrmsCacheClient {

    private static final Logger log = LoggerFactory.getLogger(HrmsCacheClient.class);

    public static final String NULL_SENTINEL = "__HRMS_NULL_SENTINEL__";
    private static final String LOCK_KEY_PREFIX = "hrms:lock:";
    private static final DefaultRedisScript<Long> UNLOCK_SCRIPT = new DefaultRedisScript<>(
            "if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) else return 0 end",
            Long.class
    );

    private final HrmsCacheProperties properties;
    private final RedisTemplate<String, Object> redisTemplate;
    private final Cache<String, Object> l1Cache;
    private final ObjectMapper objectMapper;
    private final ConcurrentHashMap<String, ReentrantLock> localLocks = new ConcurrentHashMap<>();

    public HrmsCacheClient(
            HrmsCacheProperties properties,
            RedisTemplate<String, Object> redisTemplate,
            Cache<String, Object> l1Cache,
            ObjectMapper objectMapper
    ) {
        this.properties = properties;
        this.redisTemplate = redisTemplate;
        this.l1Cache = l1Cache;
        this.objectMapper = objectMapper;
    }

    /**
     * Builds a deterministic cache key following {@code hrms:{env}:{service}:{namespace}:{tenantId}:{key}}.
     */
    public String buildKey(String namespace, String tenantId, String key) {
        String env = sanitizeSegment(properties.getEnvironment(), "dev");
        String service = sanitizeSegment(properties.getServiceName(), "hrms-service");
        String ns = requireSegment(namespace, "namespace");
        String tenant = sanitizeSegment(tenantId, "default");
        String itemKey = requireSegment(key, "key");
        return String.join(":", "hrms", env, service, ns, tenant, itemKey);
    }

    /**
     * Retrieves a cached entry from L1/L2 or computes it using single-flight stampede protection.
     */
    public <T> T getOrLoad(String namespace, String tenantId, String key, Class<T> type, Supplier<T> loader) {
        return getOrLoad(namespace, tenantId, key, type, Duration.ofSeconds(properties.getDefaultTtlSeconds()), loader);
    }

    /**
     * Retrieves a cached entry from L1/L2 with an explicit TTL, or computes it via {@code loader}.
     */
    public <T> T getOrLoad(String namespace, String tenantId, String key, Class<T> type, Duration ttl, Supplier<T> loader) {
        String fullKey = buildKey(namespace, tenantId, key);

        // 1. Fast path: check L1 Caffeine
        Object l1Value = readL1(fullKey);
        if (l1Value != null) {
            return unwrapSentinel(l1Value, type);
        }

        // 2. Check L2 Redis
        Object l2Value = readL2(fullKey);
        if (l2Value != null) {
            writeL1(fullKey, l2Value);
            return unwrapSentinel(l2Value, type);
        }

        // 3. Single-flight local lock (Virtual-Thread friendly ReentrantLock)
        ReentrantLock lock = localLocks.computeIfAbsent(fullKey, _ -> new ReentrantLock());
        lock.lock();
        try {
            // Double-check L1 & L2 after acquiring local lock
            Object recheckL1 = readL1(fullKey);
            if (recheckL1 != null) {
                return unwrapSentinel(recheckL1, type);
            }
            Object recheckL2 = readL2(fullKey);
            if (recheckL2 != null) {
                writeL1(fullKey, recheckL2);
                return unwrapSentinel(recheckL2, type);
            }

            // 4. Distributed Redis SET NX PX lock across microservice pods
            return loadWithDistributedLock(fullKey, type, ttl, loader);
        } finally {
            lock.unlock();
            if (!lock.hasQueuedThreads()) {
                localLocks.remove(fullKey, lock);
            }
        }
    }

    /**
     * Explicitly stores a value in both L2 Redis (with TTL jitter) and L1 Caffeine.
     */
    public void put(String namespace, String tenantId, String key, Object value, Duration ttl) {
        String fullKey = buildKey(namespace, tenantId, key);
        if (value == null) {
            Duration nullTtl = Duration.ofSeconds(Math.max(1L, properties.getNullSentinelTtlSeconds()));
            writeL2(fullKey, NULL_SENTINEL, nullTtl);
            writeL1(fullKey, NULL_SENTINEL);
            return;
        }
        Duration effectiveTtl = applyJitter(ttl != null ? ttl : Duration.ofSeconds(properties.getDefaultTtlSeconds()));
        writeL2(fullKey, value, effectiveTtl);
        writeL1(fullKey, value);
    }

    /**
     * Evicts a specific key from both L1 Caffeine and L2 Redis.
     */
    public void evict(String namespace, String tenantId, String key) {
        String fullKey = buildKey(namespace, tenantId, key);
        evictLocal(fullKey);
        try {
            redisTemplate.delete(fullKey);
        } catch (Exception ex) {
            log.warn("Failed to evict L2 Redis key [{}]: {}", fullKey, ex.getMessage());
        }
    }

    /**
     * Evicts a single full key from L1 Caffeine (invoked by Redis Pub/Sub invalidation listener).
     */
    public void evictLocal(String fullKey) {
        if (l1Cache != null && StringUtils.hasText(fullKey)) {
            l1Cache.invalidate(fullKey);
        }
    }

    /**
     * Evicts all L1 Caffeine entries matching a prefix or wildcard pattern (e.g. {@code hrms:prod:*:emp-profile:*}).
     */
    public void evictLocalByPattern(String pattern) {
        if (l1Cache == null || !StringUtils.hasText(pattern)) {
            return;
        }
        if ("*".equals(pattern)) {
            l1Cache.invalidateAll();
            return;
        }
        String regex = pattern
                .replace(".", "\\.")
                .replace("*", ".*");
        l1Cache.asMap().keySet().removeIf(k -> k.matches(regex));
    }

    private <T> T loadWithDistributedLock(String fullKey, Class<T> type, Duration ttl, Supplier<T> loader) {
        String lockKey = LOCK_KEY_PREFIX + fullKey;
        String lockToken = UUID.randomUUID().toString();
        Duration lockTimeout = Duration.ofMillis(Math.max(100L, properties.getStampedeLockTimeoutMs()));

        boolean acquired = false;
        try {
            Boolean result = redisTemplate.opsForValue().setIfAbsent(lockKey, lockToken, lockTimeout);
            acquired = Boolean.TRUE.equals(result);
        } catch (Exception ex) {
            log.warn("Redis distributed lock unavailable for [{}], proceeding with local single-flight: {}", fullKey, ex.getMessage());
        }

        if (acquired) {
            try {
                // Re-check L2 once more before hitting DB
                Object existing = readL2(fullKey);
                if (existing != null) {
                    writeL1(fullKey, existing);
                    return unwrapSentinel(existing, type);
                }

                T loaded = loader.get();
                if (loaded == null) {
                    Duration nullTtl = Duration.ofSeconds(Math.max(1L, properties.getNullSentinelTtlSeconds()));
                    writeL2(fullKey, NULL_SENTINEL, nullTtl);
                    writeL1(fullKey, NULL_SENTINEL);
                    return null;
                }

                Duration jitteredTtl = applyJitter(ttl);
                writeL2(fullKey, loaded, jitteredTtl);
                writeL1(fullKey, loaded);
                return loaded;
            } finally {
                releaseDistributedLock(lockKey, lockToken);
            }
        }

        // Another pod holds the distributed lock: brief bounded wait then re-read L2
        for (int attempt = 0; attempt < 3; attempt++) {
            try {
                Thread.sleep(50L);
            } catch (InterruptedException ie) {
                Thread.currentThread().interrupt();
                break;
            }
            Object l2AfterWait = readL2(fullKey);
            if (l2AfterWait != null) {
                writeL1(fullKey, l2AfterWait);
                return unwrapSentinel(l2AfterWait, type);
            }
        }

        // Fallback if lock holder failed or timed out
        T fallback = loader.get();
        if (fallback != null) {
            writeL2(fullKey, fallback, applyJitter(ttl));
            writeL1(fullKey, fallback);
        }
        return fallback;
    }

    private void releaseDistributedLock(String lockKey, String lockToken) {
        try {
            redisTemplate.execute(UNLOCK_SCRIPT, Collections.singletonList(lockKey), lockToken);
        } catch (Exception ex) {
            log.debug("Failed to release distributed lock [{}]: {}", lockKey, ex.getMessage());
        }
    }

    /**
     * Applies +/- jitterPercent random jitter to prevent synchronized mass expirations.
     */
    Duration applyJitter(Duration baseTtl) {
        long seconds = Math.max(1L, baseTtl.toSeconds());
        double jitter = Math.max(0.0d, Math.min(0.5d, properties.getJitterPercent()));
        if (jitter == 0.0d || seconds <= 1L) {
            return Duration.ofSeconds(seconds);
        }
        double factor = 1.0d + ThreadLocalRandom.current().nextDouble(-jitter, jitter);
        long jittered = Math.max(1L, Math.round(seconds * factor));
        return Duration.ofSeconds(jittered);
    }

    private Object readL1(String fullKey) {
        if (l1Cache == null) {
            return null;
        }
        return l1Cache.getIfPresent(fullKey);
    }

    private void writeL1(String fullKey, Object value) {
        if (l1Cache != null && value != null) {
            l1Cache.put(fullKey, value);
        }
    }

    private Object readL2(String fullKey) {
        try {
            return redisTemplate.opsForValue().get(fullKey);
        } catch (Exception ex) {
            log.warn("L2 Redis read failed for key [{}]: {}", fullKey, ex.getMessage());
            return null;
        }
    }

    private void writeL2(String fullKey, Object value, Duration ttl) {
        try {
            redisTemplate.opsForValue().set(fullKey, value, ttl);
        } catch (Exception ex) {
            log.warn("L2 Redis write failed for key [{}]: {}", fullKey, ex.getMessage());
        }
    }

    private <T> T unwrapSentinel(Object cached, Class<T> type) {
        if (NULL_SENTINEL.equals(cached)) {
            return null;
        }
        if (type.isInstance(cached)) {
            return type.cast(cached);
        }
        return objectMapper.convertValue(cached, type);
    }

    private static String sanitizeSegment(String value, String fallback) {
        return StringUtils.hasText(value) ? value.trim() : fallback;
    }

    private static String requireSegment(String value, String fieldName) {
        if (!StringUtils.hasText(value)) {
            throw new IllegalArgumentException("Cache key segment '" + fieldName + "' must not be blank");
        }
        return value.trim();
    }
}
