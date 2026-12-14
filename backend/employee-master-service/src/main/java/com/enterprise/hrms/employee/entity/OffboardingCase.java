package com.enterprise.hrms.employee.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

/**
 * JPA entity representing an employee resignation, asset clearance, and FnF settlement case.
 */
@Entity
@Table(name = "offboarding_case")
public class OffboardingCase {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "case_id", nullable = false, unique = true, length = 64)
    private String caseId;

    @Column(name = "employee_id", nullable = false, length = 64)
    private String employeeId;

    @Column(name = "employee_name", nullable = false, length = 200)
    private String employeeName;

    @Column(name = "last_working_day", nullable = false, length = 32)
    private String lastWorkingDay;

    @Column(name = "reason", length = 500)
    private String reason;

    @Column(name = "asset_clearance", nullable = false, length = 32)
    private String assetClearance = "PENDING";

    @Column(name = "fnf_status", nullable = false, length = 32)
    private String fnfStatus = "PENDING_CHECKER";

    @Column(name = "fnf_amount", nullable = false, length = 64)
    private String fnfAmount = "INR 1,45,000";

    @Column(name = "remarks", length = 500)
    private String remarks;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    @Column(name = "maker_id")
    private String makerId;

    @Column(name = "checker_id")
    private String checkerId;

    public String getMakerId() { return makerId; }
    public void setMakerId(String makerId) { this.makerId = makerId; }
    public String getCheckerId() { return checkerId; }
    public void setCheckerId(String checkerId) { this.checkerId = checkerId; }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getCaseId() {
        return caseId;
    }

    public void setCaseId(String caseId) {
        this.caseId = caseId;
    }

    public String getEmployeeId() {
        return employeeId;
    }

    public void setEmployeeId(String employeeId) {
        this.employeeId = employeeId;
    }

    public String getEmployeeName() {
        return employeeName;
    }

    public void setEmployeeName(String employeeName) {
        this.employeeName = employeeName;
    }

    public String getLastWorkingDay() {
        return lastWorkingDay;
    }

    public void setLastWorkingDay(String lastWorkingDay) {
        this.lastWorkingDay = lastWorkingDay;
    }

    public String getReason() {
        return reason;
    }

    public void setReason(String reason) {
        this.reason = reason;
    }

    public String getAssetClearance() {
        return assetClearance;
    }

    public void setAssetClearance(String assetClearance) {
        this.assetClearance = assetClearance;
    }

    public String getFnfStatus() {
        return fnfStatus;
    }

    public void setFnfStatus(String fnfStatus) {
        this.fnfStatus = fnfStatus;
    }

    public String getFnfAmount() {
        return fnfAmount;
    }

    public void setFnfAmount(String fnfAmount) {
        this.fnfAmount = fnfAmount;
    }

    public String getRemarks() {
        return remarks;
    }

    public void setRemarks(String remarks) {
        this.remarks = remarks;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }
}
