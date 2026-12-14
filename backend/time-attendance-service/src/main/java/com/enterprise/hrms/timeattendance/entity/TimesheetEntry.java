package com.enterprise.hrms.timeattendance.entity;

import com.fasterxml.jackson.annotation.JsonGetter;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * JPA entity representing a weekly employee timesheet entry in {@code hrms_time_db}.
 */
@Entity
@Table(name = "timesheet_entry")
public class TimesheetEntry {

    @Id
    @Column(name = "timesheet_id", nullable = false, length = 64)
    private String timesheetId;

    @Column(name = "employee_id", nullable = false, length = 64)
    private String employeeId;

    @Column(name = "week_start", nullable = false)
    private LocalDate weekStart;

    @Column(name = "project_code", nullable = false, length = 64)
    private String projectCode;

    @Column(name = "billable_hours", nullable = false, precision = 6, scale = 2)
    private BigDecimal billableHours = BigDecimal.ZERO;

    @Column(name = "non_billable_hours", nullable = false, precision = 6, scale = 2)
    private BigDecimal nonBillableHours = BigDecimal.ZERO;

    @Column(name = "night_shift_days", nullable = false)
    private int nightShiftDays;

    @Column(name = "lop_days", nullable = false, precision = 5, scale = 2)
    private BigDecimal lopDays = BigDecimal.ZERO;

    @Column(name = "leave_days", precision = 5, scale = 2)
    private BigDecimal leaveDays = BigDecimal.ZERO;

    @Column(name = "leave_type", length = 32)
    private String leaveType;

    @Column(name = "approval_status", nullable = false, length = 32)
    private String approvalStatus = "PENDING_MANAGER";

    @Column(name = "approver_id", length = 64)
    private String approverId;

    @Column(name = "pay_month", nullable = false, length = 7)
    private String payMonth;

    @Column(name = "remarks", length = 512)
    private String remarks;

    public String getTimesheetId() {
        return timesheetId;
    }

    public void setTimesheetId(String timesheetId) {
        this.timesheetId = timesheetId;
    }

    public String getEmployeeId() {
        return employeeId;
    }

    public void setEmployeeId(String employeeId) {
        this.employeeId = employeeId;
    }

    public LocalDate getWeekStart() {
        return weekStart;
    }

    @JsonGetter("weekStartDate")
    public LocalDate getWeekStartDate() {
        return weekStart;
    }

    public void setWeekStart(LocalDate weekStart) {
        this.weekStart = weekStart;
    }

    public String getProjectCode() {
        return projectCode;
    }

    public void setProjectCode(String projectCode) {
        this.projectCode = projectCode;
    }

    public BigDecimal getBillableHours() {
        return billableHours;
    }

    public void setBillableHours(BigDecimal billableHours) {
        this.billableHours = billableHours;
    }

    public BigDecimal getNonBillableHours() {
        return nonBillableHours;
    }

    public void setNonBillableHours(BigDecimal nonBillableHours) {
        this.nonBillableHours = nonBillableHours;
    }

    public int getNightShiftDays() {
        return nightShiftDays;
    }

    public void setNightShiftDays(int nightShiftDays) {
        this.nightShiftDays = nightShiftDays;
    }

    public BigDecimal getLopDays() {
        return lopDays;
    }

    public void setLopDays(BigDecimal lopDays) {
        this.lopDays = lopDays;
    }

    public BigDecimal getLeaveDays() {
        return leaveDays != null ? leaveDays : BigDecimal.ZERO;
    }

    public void setLeaveDays(BigDecimal leaveDays) {
        this.leaveDays = leaveDays;
    }

    public String getLeaveType() {
        return leaveType;
    }

    public void setLeaveType(String leaveType) {
        this.leaveType = leaveType;
    }

    public String getApprovalStatus() {
        return approvalStatus;
    }

    @JsonGetter("status")
    public String getStatus() {
        return approvalStatus;
    }

    public void setApprovalStatus(String approvalStatus) {
        this.approvalStatus = approvalStatus;
    }

    public String getApproverId() {
        return approverId;
    }

    public void setApproverId(String approverId) {
        this.approverId = approverId;
    }

    public String getPayMonth() {
        return payMonth;
    }

    public void setPayMonth(String payMonth) {
        this.payMonth = payMonth;
    }

    public String getRemarks() {
        return remarks;
    }

    public void setRemarks(String remarks) {
        this.remarks = remarks;
    }
}
