package com.enterprise.hrms.recruitment.entity;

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
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

/**
 * JPA entity representing a job requisition (JD) in {@code hrms_recruitment_db}.
 */
@Entity
@Table(name = "job_requisition")
public class JobRequisition {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "requisition_id", nullable = false, unique = true, length = 64)
    private String requisitionId;

    @Column(name = "job_title", nullable = false, length = 200)
    private String jobTitle;

    @Column(name = "grade", nullable = false, length = 32)
    private String grade;

    @Column(name = "mandatory_skills_csv", nullable = false, length = 1024)
    private String mandatorySkillsCsv;

    @Column(name = "min_exp_years", nullable = false)
    private int minExpYears;

    @Column(name = "max_exp_years", nullable = false)
    private int maxExpYears;

    @Column(name = "min_education", nullable = false, length = 128)
    private String minEducation;

    @Column(name = "client_account", length = 128)
    private String clientAccount;

    @Column(name = "hiring_manager_id", nullable = false, length = 64)
    private String hiringManagerId;

    @Column(name = "status", nullable = false, length = 32)
    private String status = "OPEN";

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

    public String getRequisitionId() {
        return requisitionId;
    }

    public void setRequisitionId(String requisitionId) {
        this.requisitionId = requisitionId;
    }

    public String getJobTitle() {
        return jobTitle;
    }

    public void setJobTitle(String jobTitle) {
        this.jobTitle = jobTitle;
    }

    public String getGrade() {
        return grade;
    }

    public void setGrade(String grade) {
        this.grade = grade;
    }

    public String getMandatorySkillsCsv() {
        return mandatorySkillsCsv;
    }

    @JsonGetter("mandatorySkills")
    public List<String> getMandatorySkills() {
        if (mandatorySkillsCsv == null || mandatorySkillsCsv.isBlank()) {
            return List.of();
        }
        return Arrays.stream(mandatorySkillsCsv.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();
    }

    public void setMandatorySkillsCsv(String mandatorySkillsCsv) {
        this.mandatorySkillsCsv = mandatorySkillsCsv;
    }

    public int getMinExpYears() {
        return minExpYears;
    }

    public void setMinExpYears(int minExpYears) {
        this.minExpYears = minExpYears;
    }

    public int getMaxExpYears() {
        return maxExpYears;
    }

    public void setMaxExpYears(int maxExpYears) {
        this.maxExpYears = maxExpYears;
    }

    public String getMinEducation() {
        return minEducation;
    }

    public void setMinEducation(String minEducation) {
        this.minEducation = minEducation;
    }

    public String getClientAccount() {
        return clientAccount;
    }

    public void setClientAccount(String clientAccount) {
        this.clientAccount = clientAccount;
    }

    public String getHiringManagerId() {
        return hiringManagerId;
    }

    public void setHiringManagerId(String hiringManagerId) {
        this.hiringManagerId = hiringManagerId;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
