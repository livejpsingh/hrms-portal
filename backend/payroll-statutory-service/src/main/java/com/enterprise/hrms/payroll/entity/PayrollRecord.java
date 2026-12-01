package com.enterprise.hrms.payroll.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

/**
 * JPA entity representing a monthly employee payroll &amp; statutory deduction record in {@code hrms_payroll_db}.
 */
@Entity
@Table(name = "payroll_records")
public class PayrollRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "payroll_id", nullable = false, unique = true, length = 64)
    private String payrollId;

    @Column(name = "batch_id", nullable = false, length = 64)
    private String batchId;

    @Column(name = "employee_id", nullable = false, length = 32)
    private String employeeId;

    @Column(name = "employee_name", length = 128)
    private String employeeName;

    @Column(name = "uan_number", length = 32)
    private String uanNumber;

    @Column(name = "employer_entity_id", nullable = false, length = 32)
    private String employerEntityId;

    @Column(name = "employer_tan", nullable = false, length = 16)
    private String employerTan;

    @Column(name = "pay_month", nullable = false, length = 7)
    private String payMonth;

    @Column(name = "basic_salary", nullable = false, precision = 14, scale = 2)
    private BigDecimal basicSalary;

    @Column(name = "hra", nullable = false, precision = 14, scale = 2)
    private BigDecimal hra;

    @Column(name = "special_allowance", nullable = false, precision = 14, scale = 2)
    private BigDecimal specialAllowance;

    @Column(name = "gross_earnings", nullable = false, precision = 14, scale = 2)
    private BigDecimal grossEarnings;

    @Column(name = "epf_employee_12_pct", nullable = false, precision = 14, scale = 2)
    private BigDecimal epfEmployee12Pct;

    @Column(name = "professional_tax", nullable = false, precision = 14, scale = 2)
    private BigDecimal professionalTax;

    @Column(name = "tds", nullable = false, precision = 14, scale = 2)
    private BigDecimal tds;

    @Column(name = "total_deductions", nullable = false, precision = 14, scale = 2)
    private BigDecimal totalDeductions;

    @Column(name = "net_pay", nullable = false, precision = 14, scale = 2)
    private BigDecimal netPay;

    @Column(name = "lop_days", nullable = false)
    private int lopDays = 0;

    @Column(name = "payslip_doc_id", length = 64)
    private String payslipDocId;

    @Column(name = "form16_doc_id", length = 64)
    private String form16DocId;

    @Column(name = "status", nullable = false, length = 32)
    private String status = "PROCESSED";

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        this.createdAt = Instant.now();
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getPayrollId() {
        return payrollId;
    }

    public void setPayrollId(String payrollId) {
        this.payrollId = payrollId;
    }

    public String getBatchId() {
        return batchId;
    }

    public void setBatchId(String batchId) {
        this.batchId = batchId;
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

    public String getUanNumber() {
        return uanNumber;
    }

    public void setUanNumber(String uanNumber) {
        this.uanNumber = uanNumber;
    }

    public String getEmployerEntityId() {
        return employerEntityId;
    }

    public void setEmployerEntityId(String employerEntityId) {
        this.employerEntityId = employerEntityId;
    }

    public String getEmployerTan() {
        return employerTan;
    }

    public void setEmployerTan(String employerTan) {
        this.employerTan = employerTan;
    }

    public String getPayMonth() {
        return payMonth;
    }

    public void setPayMonth(String payMonth) {
        this.payMonth = payMonth;
    }

    public BigDecimal getBasicSalary() {
        return basicSalary;
    }

    public void setBasicSalary(BigDecimal basicSalary) {
        this.basicSalary = basicSalary;
    }

    public BigDecimal getHra() {
        return hra;
    }

    public void setHra(BigDecimal hra) {
        this.hra = hra;
    }

    public BigDecimal getSpecialAllowance() {
        return specialAllowance;
    }

    public void setSpecialAllowance(BigDecimal specialAllowance) {
        this.specialAllowance = specialAllowance;
    }

    public BigDecimal getGrossEarnings() {
        return grossEarnings;
    }

    public void setGrossEarnings(BigDecimal grossEarnings) {
        this.grossEarnings = grossEarnings;
    }

    public BigDecimal getEpfEmployee12Pct() {
        return epfEmployee12Pct;
    }

    public void setEpfEmployee12Pct(BigDecimal epfEmployee12Pct) {
        this.epfEmployee12Pct = epfEmployee12Pct;
    }

    public BigDecimal getProfessionalTax() {
        return professionalTax;
    }

    public void setProfessionalTax(BigDecimal professionalTax) {
        this.professionalTax = professionalTax;
    }

    public BigDecimal getTds() {
        return tds;
    }

    public void setTds(BigDecimal tds) {
        this.tds = tds;
    }

    public BigDecimal getTotalDeductions() {
        return totalDeductions;
    }

    public void setTotalDeductions(BigDecimal totalDeductions) {
        this.totalDeductions = totalDeductions;
    }

    public BigDecimal getNetPay() {
        return netPay;
    }

    public void setNetPay(BigDecimal netPay) {
        this.netPay = netPay;
    }

    public int getLopDays() {
        return lopDays;
    }

    public void setLopDays(int lopDays) {
        this.lopDays = lopDays;
    }

    public String getPayslipDocId() {
        return payslipDocId;
    }

    public void setPayslipDocId(String payslipDocId) {
        this.payslipDocId = payslipDocId;
    }

    public String getForm16DocId() {
        return form16DocId;
    }

    public void setForm16DocId(String form16DocId) {
        this.form16DocId = form16DocId;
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
}
