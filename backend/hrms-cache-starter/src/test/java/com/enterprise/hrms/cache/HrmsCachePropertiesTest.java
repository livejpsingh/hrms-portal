package com.enterprise.hrms.cache;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class HrmsCachePropertiesTest {

    @Test
    void shouldProvideDefaultsAndAllowOverrides() {
        HrmsCacheProperties props = new HrmsCacheProperties();
        assertThat(props.isEnabled()).isTrue();
        assertThat(props.getEnvironment()).isEqualTo("dev");
        assertThat(props.getServiceName()).isEqualTo("hrms-service");
        assertThat(props.getDefaultTtlSeconds()).isEqualTo(900L);
        assertThat(props.getNullSentinelTtlSeconds()).isEqualTo(60L);
        assertThat(props.getJitterPercent()).isEqualTo(0.10d);
        assertThat(props.getStampedeLockTimeoutMs()).isEqualTo(5000L);
        assertThat(props.getInvalidationChannel()).isEqualTo("hrms:cache:invalidation");
        assertThat(props.getL1().isEnabled()).isTrue();
        assertThat(props.getL1().getMaxEntries()).isEqualTo(10_000L);
        assertThat(props.getL1().getTtlSeconds()).isEqualTo(120L);

        props.setEnabled(false);
        props.setEnvironment("prod");
        props.setServiceName("employee-master");
        props.setDefaultTtlSeconds(1800L);
        props.setNullSentinelTtlSeconds(30L);
        props.setJitterPercent(0.20d);
        props.setStampedeLockTimeoutMs(2500L);
        props.setInvalidationChannel("hrms:custom:invalidation");

        HrmsCacheProperties.L1Properties l1 = new HrmsCacheProperties.L1Properties();
        l1.setEnabled(false);
        l1.setMaxEntries(50_000L);
        l1.setTtlSeconds(300L);
        props.setL1(l1);

        assertThat(props.isEnabled()).isFalse();
        assertThat(props.getEnvironment()).isEqualTo("prod");
        assertThat(props.getServiceName()).isEqualTo("employee-master");
        assertThat(props.getDefaultTtlSeconds()).isEqualTo(1800L);
        assertThat(props.getNullSentinelTtlSeconds()).isEqualTo(30L);
        assertThat(props.getJitterPercent()).isEqualTo(0.20d);
        assertThat(props.getStampedeLockTimeoutMs()).isEqualTo(2500L);
        assertThat(props.getInvalidationChannel()).isEqualTo("hrms:custom:invalidation");
        assertThat(props.getL1().isEnabled()).isFalse();
        assertThat(props.getL1().getMaxEntries()).isEqualTo(50_000L);
        assertThat(props.getL1().getTtlSeconds()).isEqualTo(300L);
    }
}
