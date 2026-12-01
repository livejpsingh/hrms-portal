package com.enterprise.hrms.onboardingdocs.entity;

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
 * JPA entity representing a WORM-locked legal onboarding document in {@code hrms_onboarding_db}.
 */
@Entity
@Table(name = "legal_document")
public class LegalDocument {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "doc_id", nullable = false, unique = true, length = 64)
    private String docId;

    @Column(name = "application_id", nullable = false, length = 64)
    private String applicationId;

    @Column(name = "employee_id", length = 64)
    private String employeeId;

    @Column(name = "doc_type", nullable = false, length = 64)
    private String docType;

    @Column(name = "template_version", nullable = false, length = 32)
    private String templateVersion = "v1.0";

    @Column(name = "esign_status", nullable = false, length = 32)
    private String esignStatus;

    @Column(name = "worm_locked", nullable = false)
    private boolean wormLocked = true;

    @Column(name = "minio_object_key", nullable = false, length = 256)
    private String minioObjectKey;

    @Column(name = "sha256_checksum", nullable = false, length = 128)
    private String sha256Checksum;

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

    public String getDocId() {
        return docId;
    }

    public void setDocId(String docId) {
        this.docId = docId;
    }

    public String getApplicationId() {
        return applicationId;
    }

    public void setApplicationId(String applicationId) {
        this.applicationId = applicationId;
    }

    public String getEmployeeId() {
        return employeeId;
    }

    public void setEmployeeId(String employeeId) {
        this.employeeId = employeeId;
    }

    public String getDocType() {
        return docType;
    }

    public void setDocType(String docType) {
        this.docType = docType;
    }

    public String getTemplateVersion() {
        return templateVersion;
    }

    public void setTemplateVersion(String templateVersion) {
        this.templateVersion = templateVersion;
    }

    public String getEsignStatus() {
        return esignStatus;
    }

    public void setEsignStatus(String esignStatus) {
        this.esignStatus = esignStatus;
    }

    public boolean isWormLocked() {
        return wormLocked;
    }

    public void setWormLocked(boolean wormLocked) {
        this.wormLocked = wormLocked;
    }

    public String getMinioObjectKey() {
        return minioObjectKey;
    }

    public void setMinioObjectKey(String minioObjectKey) {
        this.minioObjectKey = minioObjectKey;
    }

    public String getSha256Checksum() {
        return sha256Checksum;
    }

    public void setSha256Checksum(String sha256Checksum) {
        this.sha256Checksum = sha256Checksum;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
