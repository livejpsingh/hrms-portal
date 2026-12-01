package com.enterprise.hrms.platform;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Configuration properties for the HRMS platform starter.
 */
@ConfigurationProperties(prefix = "hrms.platform")
public class HrmsPlatformProperties {

    private OutboxProperties outbox = new OutboxProperties();
    private CryptoProperties crypto = new CryptoProperties();

    public OutboxProperties getOutbox() {
        return outbox;
    }

    public void setOutbox(OutboxProperties outbox) {
        this.outbox = outbox;
    }

    public CryptoProperties getCrypto() {
        return crypto;
    }

    public void setCrypto(CryptoProperties crypto) {
        this.crypto = crypto;
    }

    /**
     * Transactional outbox polling configuration.
     */
    public static class OutboxProperties {
        private boolean enabled = true;
        private long pollIntervalMs = 5000L;

        public boolean isEnabled() {
            return enabled;
        }

        public void setEnabled(boolean enabled) {
            this.enabled = enabled;
        }

        public long getPollIntervalMs() {
            return pollIntervalMs;
        }

        public void setPollIntervalMs(long pollIntervalMs) {
            this.pollIntervalMs = pollIntervalMs;
        }
    }

    /**
     * PII encryption configuration backed by Vault Transit / secret store.
     */
    public static class CryptoProperties {
        private String piiKey = "hrms-dev-default-pii-encryption-key-change-in-vault";

        public String getPiiKey() {
            return piiKey;
        }

        public void setPiiKey(String piiKey) {
            this.piiKey = piiKey;
        }
    }
}
