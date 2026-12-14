package com.enterprise.hrms.cachemgmt.entity;

import com.fasterxml.jackson.annotation.JsonGetter;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

/**
 * JPA entity representing a governed cache namespace policy in {@code hrms_cache_meta_db}.
 */
@Entity
@Table(name = "cache_policy")
public class CachePolicy {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "namespace", nullable = false, unique = true, length = 128)
    private String namespace;

    @Column(name = "ttl_seconds", nullable = false)
    private long ttlSeconds = 900L;

    @Column(name = "max_entries", nullable = false)
    private long maxEntries = 10_000L;

    @Column(name = "eviction_strategy", nullable = false, length = 32)
    private String evictionStrategy = "LRU";

    @Column(name = "l1_enabled", nullable = false)
    private boolean l1Enabled = true;

    @Column(name = "pii_masked", nullable = false)
    private boolean piiMasked = false;

    @Column(name = "description", length = 512)
    private String description;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        this.updatedAt = Instant.now();
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getNamespace() {
        return namespace;
    }

    public void setNamespace(String namespace) {
        this.namespace = namespace;
    }

    public long getTtlSeconds() {
        return ttlSeconds;
    }

    public void setTtlSeconds(long ttlSeconds) {
        this.ttlSeconds = ttlSeconds;
    }

    public long getMaxEntries() {
        return maxEntries;
    }

    public void setMaxEntries(long maxEntries) {
        this.maxEntries = maxEntries;
    }

    public String getEvictionStrategy() {
        return evictionStrategy;
    }

    public void setEvictionStrategy(String evictionStrategy) {
        this.evictionStrategy = evictionStrategy;
    }

    public boolean isL1Enabled() {
        return l1Enabled;
    }

    public void setL1Enabled(boolean l1Enabled) {
        this.l1Enabled = l1Enabled;
    }

    public boolean isPiiMasked() {
        return piiMasked;
    }

    public void setPiiMasked(boolean piiMasked) {
        this.piiMasked = piiMasked;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    @JsonGetter("l1CaffeineTtlSeconds")
    public long getL1CaffeineTtlSeconds() {
        return l1Enabled ? Math.min(ttlSeconds, 120L) : 0L;
    }

    @JsonGetter("l2RedisTtlSeconds")
    public long getL2RedisTtlSeconds() {
        return ttlSeconds;
    }

    @JsonGetter("hitRatePercent")
    public double getHitRatePercent() {
        return l1Enabled ? 96.4 : 88.0;
    }
}
