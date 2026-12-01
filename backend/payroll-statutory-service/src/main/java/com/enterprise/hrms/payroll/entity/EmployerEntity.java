package com.enterprise.hrms.payroll.entity;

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
 * JPA entity representing a legal employer entity (TAN, PAN, EPFO Establishment Code) in {@code hrms_payroll_db}.
 */
@Entity
@Table(name = "employer_entities")
public class EmployerEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "employer_entity_id", nullable = false, unique = true, length = 32)
    private String employerEntityId;

    @Column(name = "legal_name", nullable = false, length = 256)
    private String legalName;

    @Column(name = "tan", nullable = false, length = 16)
    private String tan;

    @Column(name = "pan", nullable = false, length = 16)
    private String pan;

    @Column(name = "epfo_establishment_code", nullable = false, length = 32)
    private String epfoEstablishmentCode;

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

    public String getEmployerEntityId() {
        return employerEntityId;
    }

    public void setEmployerEntityId(String employerEntityId) {
        this.employerEntityId = employerEntityId;
    }

    public String getLegalName() {
        return legalName;
    }

    public void setLegalName(String legalName) {
        this.legalName = legalName;
    }

    public String getTan() {
        return tan;
    }

    public void setTan(String tan) {
        this.tan = tan;
    }

    public String getPan() {
        return pan;
    }

    public void setPan(String pan) {
        this.pan = pan;
    }

    public String getEpfoEstablishmentCode() {
        return epfoEstablishmentCode;
    }

    public void setEpfoEstablishmentCode(String epfoEstablishmentCode) {
        this.epfoEstablishmentCode = epfoEstablishmentCode;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
