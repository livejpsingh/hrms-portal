package com.enterprise.hrms.cachemgmt.entity;

import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class CachePolicyTest {

    @Test
    void shouldStoreFieldsAndInvokeLifecycleHooks() {
        CachePolicy policy = new CachePolicy();
        UUID id = UUID.randomUUID();
        policy.setId(id);
        policy.setNamespace("emp-profile");
        policy.setTtlSeconds(900L);
        policy.setMaxEntries(50_000L);
        policy.setEvictionStrategy("LRU");
        policy.setL1Enabled(true);
        policy.setPiiMasked(true);
        policy.setDescription("Employee profile cache");

        policy.onCreate();
        assertThat(policy.getCreatedAt()).isNotNull();
        assertThat(policy.getUpdatedAt()).isNotNull();

        policy.onUpdate();
        assertThat(policy.getId()).isEqualTo(id);
        assertThat(policy.getNamespace()).isEqualTo("emp-profile");
        assertThat(policy.getTtlSeconds()).isEqualTo(900L);
        assertThat(policy.getMaxEntries()).isEqualTo(50_000L);
        assertThat(policy.getEvictionStrategy()).isEqualTo("LRU");
        assertThat(policy.isL1Enabled()).isTrue();
        assertThat(policy.isPiiMasked()).isTrue();
        assertThat(policy.getDescription()).isEqualTo("Employee profile cache");
    }
}
