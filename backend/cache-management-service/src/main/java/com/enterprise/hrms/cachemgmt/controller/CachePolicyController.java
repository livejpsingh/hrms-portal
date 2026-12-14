package com.enterprise.hrms.cachemgmt.controller;

import com.enterprise.hrms.cache.HrmsCacheProperties;
import com.enterprise.hrms.cachemgmt.entity.CachePolicy;
import com.enterprise.hrms.cachemgmt.repository.CachePolicyRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.redis.core.Cursor;
import org.springframework.data.redis.core.ScanOptions;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * Admin REST API for governing cache policies and broadcasting cross-service cache invalidations
 * over Redis Pub/Sub channel {@code hrms:cache:invalidation}.
 */
@RestController
@RequestMapping({"/api/v1/cache", "/api/v1/admin/cache"})
public class CachePolicyController {

    private static final Logger log = LoggerFactory.getLogger(CachePolicyController.class);

    private final CachePolicyRepository policyRepository;
    private final StringRedisTemplate stringRedisTemplate;
    private final HrmsCacheProperties cacheProperties;

    public CachePolicyController(
            CachePolicyRepository policyRepository,
            StringRedisTemplate stringRedisTemplate,
            HrmsCacheProperties cacheProperties
    ) {
        this.policyRepository = policyRepository;
        this.stringRedisTemplate = stringRedisTemplate;
        this.cacheProperties = cacheProperties;
    }

    @GetMapping("/policies")
    public List<CachePolicy> listPolicies() {
        return policyRepository.findAll();
    }

    @GetMapping("/policies/{namespace}")
    public CachePolicy getPolicy(@PathVariable String namespace) {
        return policyRepository.findByNamespace(namespace)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Cache policy not found for namespace: " + namespace));
    }

    @PostMapping("/policies")
    public ResponseEntity<CachePolicy> upsertPolicy(@Valid @RequestBody CachePolicyRequest request) {
        CachePolicy policy = policyRepository.findByNamespace(request.namespace())
                .orElseGet(CachePolicy::new);
        policy.setNamespace(request.namespace().trim());
        policy.setTtlSeconds(request.ttlSeconds());
        policy.setMaxEntries(request.maxEntries());
        policy.setEvictionStrategy(StringUtils.hasText(request.evictionStrategy()) ? request.evictionStrategy().trim() : "LRU");
        policy.setL1Enabled(request.l1Enabled());
        policy.setPiiMasked(request.piiMasked());
        policy.setDescription(request.description());

        CachePolicy saved = policyRepository.save(policy);
        return ResponseEntity.status(HttpStatus.OK).body(saved);
    }

    @DeleteMapping("/policies/{namespace}")
    @Transactional
    public ResponseEntity<Void> deletePolicy(@PathVariable String namespace) {
        if (policyRepository.findByNamespace(namespace).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Cache policy not found for namespace: " + namespace);
        }
        policyRepository.deleteByNamespace(namespace);
        return ResponseEntity.noContent().build();
    }

    /**
     * Evicts matching keys from L2 Redis and publishes an invalidation broadcast to
     * {@code hrms:cache:invalidation} so all microservices evict their L1 Caffeine caches.
     */
    @PostMapping("/evict")
    public EvictResponse evict(@Valid @RequestBody EvictRequest request) {
        String pattern = resolveInvalidationPattern(request);
        long deletedKeys = deleteMatchingRedisKeys(pattern);

        String channel = cacheProperties.getInvalidationChannel();
        stringRedisTemplate.convertAndSend(channel, pattern);
        log.info("Published cache invalidation for pattern [{}] to channel [{}], deleted {} L2 keys",
                pattern, channel, deletedKeys);

        return new EvictResponse(pattern, channel, deletedKeys, Instant.now());
    }

    @GetMapping("/stats")
    public Map<String, Object> stats() {
        Long dbSize = stringRedisTemplate.execute(connection -> connection.serverCommands().dbSize(), true);
        return Map.of(
                "invalidationChannel", cacheProperties.getInvalidationChannel(),
                "policyCount", policyRepository.count(),
                "redisKeyCount", dbSize != null ? dbSize : 0L,
                "timestamp", Instant.now()
        );
    }

    private String resolveInvalidationPattern(EvictRequest request) {
        if (StringUtils.hasText(request.fullKey())) {
            return request.fullKey().trim();
        }
        String env = StringUtils.hasText(request.environment()) ? request.environment().trim() : "*";
        String service = StringUtils.hasText(request.service()) ? request.service().trim() : "*";
        String namespace = StringUtils.hasText(request.namespace()) ? request.namespace().trim() : "*";
        String tenantId = StringUtils.hasText(request.tenantId()) ? request.tenantId().trim() : "*";
        String key = StringUtils.hasText(request.key()) ? request.key().trim() : "*";
        return String.join(":", "hrms", env, service, namespace, tenantId, key);
    }

    private long deleteMatchingRedisKeys(String pattern) {
        if (!pattern.contains("*")) {
            Boolean deleted = stringRedisTemplate.delete(pattern);
            return Boolean.TRUE.equals(deleted) ? 1L : 0L;
        }

        List<String> keysToDelete = new ArrayList<>();
        ScanOptions options = ScanOptions.scanOptions().match(pattern).count(500).build();
        try (Cursor<byte[]> cursor = stringRedisTemplate.execute(
                connection -> connection.keyCommands().scan(options), true)) {
            if (cursor != null) {
                while (cursor.hasNext()) {
                    keysToDelete.add(new String(cursor.next(), StandardCharsets.UTF_8));
                }
            }
        }
        if (keysToDelete.isEmpty()) {
            return 0L;
        }
        Long deleted = stringRedisTemplate.delete(keysToDelete);
        return deleted != null ? deleted : 0L;
    }

    public record CachePolicyRequest(
            @NotBlank String namespace,
            @Min(1) long ttlSeconds,
            @Min(1) long maxEntries,
            String evictionStrategy,
            boolean l1Enabled,
            boolean piiMasked,
            String description
    ) {
    }

    public record EvictRequest(
            String fullKey,
            String environment,
            String service,
            String namespace,
            String tenantId,
            String key
    ) {
    }

    public record EvictResponse(
            String pattern,
            String channel,
            long deletedL2Keys,
            Instant evictedAt
    ) {
    }
}
