package com.enterprise.hrms.cache;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Configuration properties for the HRMS distributed L1 (Caffeine) + L2 (Redis) cache starter.
 */
@ConfigurationProperties(prefix = "hrms.cache")
public class HrmsCacheProperties {

    /**
     * Master switch to enable or disable HRMS caching auto-configuration.
     */
    private boolean enabled = true;

    /**
     * Deployment environment segment used in deterministic cache keys (e.g. dev, staging, prod).
     */
    private String environment = "dev";

    /**
     * Microservice identifier used in deterministic cache keys.
     */
    private String serviceName = "hrms-service";

    /**
     * Default L2 Redis TTL in seconds when not explicitly overridden.
     */
    private long defaultTtlSeconds = 900L;

    /**
     * TTL in seconds for negative/null-sentinel entries to prevent cache penetration.
     */
    private long nullSentinelTtlSeconds = 60L;

    /**
     * Fractional jitter applied to TTLs (e.g., 0.10 = +/-10%) to prevent thundering herd expiration.
     */
    private double jitterPercent = 0.10d;

    /**
     * Distributed lock lease timeout in milliseconds for single-flight stampede protection.
     */
    private long stampedeLockTimeoutMs = 5000L;

    /**
     * Redis Pub/Sub channel used by cache-management-service to broadcast L1 invalidations.
     */
    private String invalidationChannel = "hrms:cache:invalidation";

    /**
     * Local L1 Caffeine cache settings.
     */
    private L1Properties l1 = new L1Properties();

    public boolean isEnabled() {
        return enabled;
    }

    public void setEnabled(boolean enabled) {
        this.enabled = enabled;
    }

    public String getEnvironment() {
        return environment;
    }

    public void setEnvironment(String environment) {
        this.environment = environment;
    }

    public String getServiceName() {
        return serviceName;
    }

    public void setServiceName(String serviceName) {
        this.serviceName = serviceName;
    }

    public long getDefaultTtlSeconds() {
        return defaultTtlSeconds;
    }

    public void setDefaultTtlSeconds(long defaultTtlSeconds) {
        this.defaultTtlSeconds = defaultTtlSeconds;
    }

    public long getNullSentinelTtlSeconds() {
        return nullSentinelTtlSeconds;
    }

    public void setNullSentinelTtlSeconds(long nullSentinelTtlSeconds) {
        this.nullSentinelTtlSeconds = nullSentinelTtlSeconds;
    }

    public double getJitterPercent() {
        return jitterPercent;
    }

    public void setJitterPercent(double jitterPercent) {
        this.jitterPercent = jitterPercent;
    }

    public long getStampedeLockTimeoutMs() {
        return stampedeLockTimeoutMs;
    }

    public void setStampedeLockTimeoutMs(long stampedeLockTimeoutMs) {
        this.stampedeLockTimeoutMs = stampedeLockTimeoutMs;
    }

    public String getInvalidationChannel() {
        return invalidationChannel;
    }

    public void setInvalidationChannel(String invalidationChannel) {
        this.invalidationChannel = invalidationChannel;
    }

    public L1Properties getL1() {
        return l1;
    }

    public void setL1(L1Properties l1) {
        this.l1 = l1;
    }

    public static class L1Properties {
        private boolean enabled = true;
        private long maxEntries = 10_000L;
        private long ttlSeconds = 120L;

        public boolean isEnabled() {
            return enabled;
        }

        public void setEnabled(boolean enabled) {
            this.enabled = enabled;
        }

        public long getMaxEntries() {
            return maxEntries;
        }

        public void setMaxEntries(long maxEntries) {
            this.maxEntries = maxEntries;
        }

        public long getTtlSeconds() {
            return ttlSeconds;
        }

        public void setTtlSeconds(long ttlSeconds) {
            this.ttlSeconds = ttlSeconds;
        }
    }
}
