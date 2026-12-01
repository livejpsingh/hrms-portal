package com.enterprise.hrms.riskaudit.entity;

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
 * JPA entity representing a pre-onboarding risk, JD compliance, and Maker-Checker audit record
 * in {@code hrms_risk_db}.
 */
@Entity
@Table(name = "pre_onboarding_risk_audit")
public class PreOnboardingRiskAudit {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "application_id", nullable = false, unique = true, length = 64)
    private String applicationId;

    @Column(name = "candidate_name", nullable = false, length = 160)
    private String candidateName;

    @Column(name = "requisition_id", nullable = false, length = 64)
    private String requisitionId;

    @Column(name = "jd_match_score", nullable = false)
    private int jdMatchScore;

    @Column(name = "duplicate_pan_flag", nullable = false)
    private boolean duplicatePanFlag;

    @Column(name = "cooling_off_flag", nullable = false)
    private boolean coolingOffFlag;

    @Column(name = "risk_level", nullable = false, length = 32)
    private String riskLevel;

    @Column(name = "bgv_overall_status", nullable = false, length = 32)
    private String bgvOverallStatus = "GREEN";

    @Column(name = "maker_user", length = 64)
    private String makerUser;

    @Column(name = "checker_user", length = 64)
    private String checkerUser;

    @Column(name = "audit_status", nullable = false, length = 48)
    private String auditStatus;

    @Column(name = "justification", length = 1024)
    private String justification;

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

    public String getApplicationId() {
        return applicationId;
    }

    public void setApplicationId(String applicationId) {
        this.applicationId = applicationId;
    }

    public String getCandidateName() {
        return candidateName;
    }

    public void setCandidateName(String candidateName) {
        this.candidateName = candidateName;
    }

    public String getRequisitionId() {
        return requisitionId;
    }

    public void setRequisitionId(String requisitionId) {
        this.requisitionId = requisitionId;
    }

    public int getJdMatchScore() {
        return jdMatchScore;
    }

    public void setJdMatchScore(int jdMatchScore) {
        this.jdMatchScore = jdMatchScore;
    }

    public boolean isDuplicatePanFlag() {
        return duplicatePanFlag;
    }

    public void setDuplicatePanFlag(boolean duplicatePanFlag) {
        this.duplicatePanFlag = duplicatePanFlag;
    }

    public boolean isCoolingOffFlag() {
        return coolingOffFlag;
    }

    public void setCoolingOffFlag(boolean coolingOffFlag) {
        this.coolingOffFlag = coolingOffFlag;
    }

    public String getRiskLevel() {
        return riskLevel;
    }

    public void setRiskLevel(String riskLevel) {
        this.riskLevel = riskLevel;
    }

    public String getBgvOverallStatus() {
        return bgvOverallStatus;
    }

    public void setBgvOverallStatus(String bgvOverallStatus) {
        this.bgvOverallStatus = bgvOverallStatus;
    }

    public String getMakerUser() {
        return makerUser;
    }

    public void setMakerUser(String makerUser) {
        this.makerUser = makerUser;
    }

    public String getCheckerUser() {
        return checkerUser;
    }

    public void setCheckerUser(String checkerUser) {
        this.checkerUser = checkerUser;
    }

    public String getAuditStatus() {
        return auditStatus;
    }

    public void setAuditStatus(String auditStatus) {
        this.auditStatus = auditStatus;
    }

    public String getJustification() {
        return justification;
    }

    public void setJustification(String justification) {
        this.justification = justification;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
