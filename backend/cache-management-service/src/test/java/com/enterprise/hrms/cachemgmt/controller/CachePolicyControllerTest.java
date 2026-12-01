package com.enterprise.hrms.cachemgmt.controller;

import com.enterprise.hrms.cache.HrmsCacheProperties;
import com.enterprise.hrms.cachemgmt.entity.CachePolicy;
import com.enterprise.hrms.cachemgmt.repository.CachePolicyRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.redis.connection.RedisConnection;
import org.springframework.data.redis.connection.RedisKeyCommands;
import org.springframework.data.redis.connection.RedisServerCommands;
import org.springframework.data.redis.core.Cursor;
import org.springframework.data.redis.core.RedisCallback;
import org.springframework.data.redis.core.ScanOptions;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class CachePolicyControllerTest {

    private CachePolicyRepository repository;
    private StringRedisTemplate redisTemplate;
    private HrmsCacheProperties properties;
    private CachePolicyController controller;

    @BeforeEach
    void setUp() {
        repository = mock(CachePolicyRepository.class);
        redisTemplate = mock(StringRedisTemplate.class);
        properties = new HrmsCacheProperties();
        controller = new CachePolicyController(repository, redisTemplate, properties);
    }

    @Test
    void crudOperationsShouldWorkAndHandleNotFound() {
        CachePolicy existing = new CachePolicy();
        existing.setNamespace("emp-profile");
        when(repository.findAll()).thenReturn(List.of(existing));
        assertThat(controller.listPolicies()).hasSize(1);

        when(repository.findByNamespace("emp-profile")).thenReturn(Optional.of(existing));
        assertThat(controller.getPolicy("emp-profile").getNamespace()).isEqualTo("emp-profile");

        when(repository.findByNamespace("missing")).thenReturn(Optional.empty());
        assertThatThrownBy(() -> controller.getPolicy("missing"))
                .isInstanceOf(ResponseStatusException.class);

        when(repository.save(any(CachePolicy.class))).thenAnswer(inv -> inv.getArgument(0));
        var req = new CachePolicyController.CachePolicyRequest("jd-matrix", 1800, 10000, "", true, false, "JD");
        var resp = controller.upsertPolicy(req);
        assertThat(resp.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(resp.getBody().getEvictionStrategy()).isEqualTo("LRU");

        var reqCustom = new CachePolicyController.CachePolicyRequest("emp-profile", 900, 50000, "LFU", true, true, "Emp");
        assertThat(controller.upsertPolicy(reqCustom).getBody().getEvictionStrategy()).isEqualTo("LFU");

        assertThat(controller.deletePolicy("emp-profile").getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
        verify(repository).deleteByNamespace("emp-profile");

        assertThatThrownBy(() -> controller.deletePolicy("missing"))
                .isInstanceOf(ResponseStatusException.class);
    }

    @SuppressWarnings("unchecked")
    @Test
    void evictAndStatsShouldHandleExactWildcardAndNullDbSize() {
        // Exact fullKey evict
        when(redisTemplate.delete("hrms:prod:emp:1")).thenReturn(true);
        var exactResp = controller.evict(new CachePolicyController.EvictRequest("hrms:prod:emp:1", null, null, null, null, null));
        assertThat(exactResp.deletedL2Keys()).isEqualTo(1L);
        verify(redisTemplate).convertAndSend("hrms:cache:invalidation", "hrms:prod:emp:1");

        when(redisTemplate.delete("hrms:prod:emp:2")).thenReturn(false);
        assertThat(controller.evict(new CachePolicyController.EvictRequest("hrms:prod:emp:2", null, null, null, null, null)).deletedL2Keys())
                .isZero();

        // Wildcard SCAN evict (non-empty and empty)
        RedisConnection conn = mock(RedisConnection.class);
        RedisKeyCommands keyCmds = mock(RedisKeyCommands.class);
        Cursor<byte[]> cursor = mock(Cursor.class);
        when(conn.keyCommands()).thenReturn(keyCmds);
        when(keyCmds.scan(any(ScanOptions.class))).thenReturn(cursor);
        when(cursor.hasNext()).thenReturn(true, false);
        when(cursor.next()).thenReturn("hrms:prod:svc:ns:t1:k1".getBytes(StandardCharsets.UTF_8));
        when(redisTemplate.execute(any(RedisCallback.class), eq(true))).thenAnswer(inv -> {
            RedisCallback<?> cb = inv.getArgument(0);
            return cb.doInRedis(conn);
        });
        when(redisTemplate.delete(anyList())).thenReturn(1L);

        var wildcardResp = controller.evict(new CachePolicyController.EvictRequest(null, "prod", "svc", "ns", "t1", "*"));
        assertThat(wildcardResp.pattern()).isEqualTo("hrms:prod:svc:ns:t1:*");
        assertThat(wildcardResp.deletedL2Keys()).isEqualTo(1L);

        // Wildcard empty scan & null cursor
        when(cursor.hasNext()).thenReturn(false);
        assertThat(controller.evict(new CachePolicyController.EvictRequest(null, null, null, null, null, null)).deletedL2Keys())
                .isZero();

        when(keyCmds.scan(any(ScanOptions.class))).thenReturn(null);
        assertThat(controller.evict(new CachePolicyController.EvictRequest(null, "dev", "svc", "ns", "t1", "*")).deletedL2Keys())
                .isZero();

        when(redisTemplate.delete(anyList())).thenReturn(null);
        when(keyCmds.scan(any(ScanOptions.class))).thenReturn(cursor);
        when(cursor.hasNext()).thenReturn(true, false);
        assertThat(controller.evict(new CachePolicyController.EvictRequest(null, "dev", "svc", "ns", "t1", "*")).deletedL2Keys())
                .isZero();

        // Stats (with dbSize and null dbSize)
        RedisServerCommands serverCmds = mock(RedisServerCommands.class);
        when(conn.serverCommands()).thenReturn(serverCmds);
        when(serverCmds.dbSize()).thenReturn(42L);
        when(repository.count()).thenReturn(5L);
        Map<String, Object> stats = controller.stats();
        assertThat(stats.get("redisKeyCount")).isEqualTo(42L);
        assertThat(stats.get("policyCount")).isEqualTo(5L);

        when(serverCmds.dbSize()).thenReturn(null);
        assertThat(controller.stats().get("redisKeyCount")).isEqualTo(0L);
    }
}
