package com.enterprise.hrms.bgv.entity;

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
 * JPA entity representing an individual BGV verification check item
 * ({@code EDUCATION}, {@code EMPLOYMENT}, {@code CRIMINAL}, {@code ADDRESS}, {@code UAN_HISTORY}).
 */
@Entity
@Table(name = "bgv_report_item")
public class BgvReportItem {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "bgv_case_id", nullable = false, length = 64)
    private String bgvCaseId;

    @Column(name = "check_type", nullable = false, length = 48)
    private String checkType;

    @Column(name = "status", nullable = false, length = 32)
    private String status = "PENDING";

    @Column(name = "doc_id", length = 64)
    private String docId;

    @Column(name = "sha256", length = 128)
    private String sha256;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    @PreUpdate
    void onTouch() {
        this.updatedAt = Instant.now();
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getBgvCaseId() {
        return bgvCaseId;
    }

    public void setBgvCaseId(String bgvCaseId) {
        this.bgvCaseId = bgvCaseId;
    }

    public String getCheckType() {
        return checkType;
    }

    public void setCheckType(String checkType) {
        this.checkType = checkType;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getDocId() {
        return docId;
    }

    public void setDocId(String docId) {
        this.docId = docId;
    }

    public String getSha256() {
        return sha256;
    }

    public void setSha256(String sha256) {
        this.sha256 = sha256;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
