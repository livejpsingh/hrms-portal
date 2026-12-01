package com.enterprise.hrms.notification.config;

import org.junit.jupiter.api.Test;
import software.amazon.awssdk.services.s3.S3Client;

import static org.assertj.core.api.Assertions.assertThat;

class WormStorageConfigTest {

    @Test
    void propertiesAndS3ClientBeanShouldInitialize() {
        WormStorageProperties props = new WormStorageProperties();
        props.setEndpoint("http://localhost:9000");
        props.setRegion("us-east-1");
        props.setBucket("hrms-worm-docs");
        props.setAccessKey("minioadmin");
        props.setSecretKey("minioadmin");
        props.setRetentionDays(3650L);

        assertThat(props.getEndpoint()).isEqualTo("http://localhost:9000");
        assertThat(props.getRegion()).isEqualTo("us-east-1");
        assertThat(props.getBucket()).isEqualTo("hrms-worm-docs");
        assertThat(props.getAccessKey()).isEqualTo("minioadmin");
        assertThat(props.getSecretKey()).isEqualTo("minioadmin");
        assertThat(props.getRetentionDays()).isEqualTo(3650L);

        S3ClientConfig config = new S3ClientConfig();
        try (S3Client client = config.s3Client(props)) {
            assertThat(client).isNotNull();
        }
    }
}
