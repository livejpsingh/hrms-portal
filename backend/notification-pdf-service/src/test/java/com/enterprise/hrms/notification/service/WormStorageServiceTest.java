package com.enterprise.hrms.notification.service;

import com.enterprise.hrms.notification.config.WormStorageProperties;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import software.amazon.awssdk.core.ResponseBytes;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectResponse;
import software.amazon.awssdk.services.s3.model.ObjectLockMode;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectResponse;

import java.nio.charset.StandardCharsets;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class WormStorageServiceTest {

    private S3Client s3Client;
    private WormStorageProperties properties;
    private WormStorageService service;

    @BeforeEach
    void setUp() {
        s3Client = mock(S3Client.class);
        properties = new WormStorageProperties();
        properties.setBucket("hrms-worm-docs");
        properties.setRetentionDays(2555L);
        service = new WormStorageService(s3Client, properties);
    }

    @Test
    void storePdfShouldUploadWithComplianceObjectLockAndMetadata() {
        when(s3Client.putObject(any(PutObjectRequest.class), any(RequestBody.class)))
                .thenReturn(PutObjectResponse.builder().build());

        byte[] content = "%PDF-1.4 test".getBytes(StandardCharsets.UTF_8);
        String key = service.storePdf("doc-123", content, "abc123", "OFFER_LETTER");

        assertThat(key).isEqualTo("worm/offer_letter/doc-123.pdf");

        ArgumentCaptor<PutObjectRequest> captor = ArgumentCaptor.forClass(PutObjectRequest.class);
        verify(s3Client).putObject(captor.capture(), any(RequestBody.class));
        PutObjectRequest req = captor.getValue();
        assertThat(req.bucket()).isEqualTo("hrms-worm-docs");
        assertThat(req.key()).isEqualTo("worm/offer_letter/doc-123.pdf");
        assertThat(req.contentType()).isEqualTo("application/pdf");
        assertThat(req.objectLockMode()).isEqualTo(ObjectLockMode.COMPLIANCE);
        assertThat(req.objectLockRetainUntilDate()).isNotNull();
        assertThat(req.metadata()).containsEntry("doc-id", "doc-123")
                .containsEntry("sha256", "abc123")
                .containsEntry("template-code", "OFFER_LETTER");
    }

    @Test
    void fetchPdfShouldReturnBytesFromS3() {
        byte[] expected = "%PDF-1.4 stored".getBytes(StandardCharsets.UTF_8);
        ResponseBytes<GetObjectResponse> responseBytes =
                ResponseBytes.fromByteArray(GetObjectResponse.builder().build(), expected);
        when(s3Client.getObjectAsBytes(any(GetObjectRequest.class))).thenReturn(responseBytes);

        byte[] actual = service.fetchPdf("worm/offer_letter/doc-123.pdf");
        assertThat(actual).isEqualTo(expected);

        ArgumentCaptor<GetObjectRequest> captor = ArgumentCaptor.forClass(GetObjectRequest.class);
        verify(s3Client).getObjectAsBytes(captor.capture());
        assertThat(captor.getValue().bucket()).isEqualTo("hrms-worm-docs");
        assertThat(captor.getValue().key()).isEqualTo("worm/offer_letter/doc-123.pdf");
    }
}
