package com.enterprise.hrms.notification.service;

import com.enterprise.hrms.notification.config.WormStorageProperties;
import org.springframework.stereotype.Service;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.ObjectLockMode;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;

/**
 * Stores and retrieves immutable WORM-locked PDF documents in RustFS / MinIO S3 buckets.
 */
@Service
public class WormStorageService {

    private final S3Client s3Client;
    private final WormStorageProperties properties;

    public WormStorageService(S3Client s3Client, WormStorageProperties properties) {
        this.s3Client = s3Client;
        this.properties = properties;
    }

    /**
     * Uploads PDF bytes with COMPLIANCE object lock mode and SHA-256 metadata.
     *
     * @return the S3 object key where the PDF was stored
     */
    public String storePdf(String docId, byte[] pdfBytes, String sha256Checksum, String templateCode) {
        String objectKey = "worm/" + templateCode.toLowerCase() + "/" + docId + ".pdf";
        Instant retainUntil = Instant.now().plus(Duration.ofDays(properties.getRetentionDays()));

        PutObjectRequest request = PutObjectRequest.builder()
                .bucket(properties.getBucket())
                .key(objectKey)
                .contentType("application/pdf")
                .objectLockMode(ObjectLockMode.COMPLIANCE)
                .objectLockRetainUntilDate(retainUntil)
                .metadata(Map.of(
                        "doc-id", docId,
                        "sha256", sha256Checksum,
                        "template-code", templateCode
                ))
                .build();

        s3Client.putObject(request, RequestBody.fromBytes(pdfBytes));
        return objectKey;
    }

    /**
     * Fetches a stored PDF's raw bytes from S3 by object key.
     */
    public byte[] fetchPdf(String objectKey) {
        GetObjectRequest request = GetObjectRequest.builder()
                .bucket(properties.getBucket())
                .key(objectKey)
                .build();
        return s3Client.getObjectAsBytes(request).asByteArray();
    }
}
