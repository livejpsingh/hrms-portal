package com.enterprise.hrms.payroll.entity;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class PayrollEntityTest {

    @Test
    void employerEntityShouldStoreFieldsAndInvokeLifecycleHooks() {
        EmployerEntity entity = new EmployerEntity();
        UUID id = UUID.randomUUID();
        entity.setId(id);
        entity.setEmployerEntityId("TCSL-IN");
        entity.setLegalName("Tata Consultancy Services Limited");
        entity.setTan("MUMT12345E");
        entity.setPan("AAACT2727Q");
        entity.setEpfoEstablishmentCode("MHBAN0012345000");

        entity.onCreate();
        entity.onUpdate();

        assertThat(entity.getId()).isEqualTo(id);
        assertThat(entity.getEmployerEntityId()).isEqualTo("TCSL-IN");
        assertThat(entity.getLegalName()).isEqualTo("Tata Consultancy Services Limited");
        assertThat(entity.getTan()).isEqualTo("MUMT12345E");
        assertThat(entity.getPan()).isEqualTo("AAACT2727Q");
        assertThat(entity.getEpfoEstablishmentCode()).isEqualTo("MHBAN0012345000");
        assertThat(entity.getCreatedAt()).isNotNull();
        assertThat(entity.getUpdatedAt()).isNotNull();
    }

    @Test
    void payrollRecordShouldStoreFieldsAndInvokeLifecycleHooks() {
        PayrollRecord record = new PayrollRecord();
        UUID id = UUID.randomUUID();
        record.setId(id);
        record.setPayrollId("PAY-202611-1001");
        record.setBatchId("PAY-BATCH-202611");
        record.setEmployeeId("EMP1001");
        record.setEmployeeName("Arjun Mehta");
        record.setUanNumber("100987654321");
        record.setEmployerEntityId("TCSL-IN");
        record.setEmployerTan("MUMT12345E");
        record.setPayMonth("2026-11");
        record.setBasicSalary(new BigDecimal("100000.00"));
        record.setHra(new BigDecimal("50000.00"));
        record.setSpecialAllowance(new BigDecimal("80000.00"));
        record.setGrossEarnings(new BigDecimal("230000.00"));
        record.setEpfEmployee12Pct(new BigDecimal("12000.00"));
        record.setProfessionalTax(new BigDecimal("200.00"));
        record.setTds(new BigDecimal("34900.00"));
        record.setTotalDeductions(new BigDecimal("47100.00"));
        record.setNetPay(new BigDecimal("182900.00"));
        record.setLopDays(0);
        record.setPayslipDocId("DOC-PAY-1001");
        record.setForm16DocId("F16-FY2627-1001");
        record.setStatus("PROCESSED");

        record.onCreate();

        assertThat(record.getId()).isEqualTo(id);
        assertThat(record.getPayrollId()).isEqualTo("PAY-202611-1001");
        assertThat(record.getBatchId()).isEqualTo("PAY-BATCH-202611");
        assertThat(record.getEmployeeId()).isEqualTo("EMP1001");
        assertThat(record.getEmployeeName()).isEqualTo("Arjun Mehta");
        assertThat(record.getUanNumber()).isEqualTo("100987654321");
        assertThat(record.getEmployerEntityId()).isEqualTo("TCSL-IN");
        assertThat(record.getEmployerTan()).isEqualTo("MUMT12345E");
        assertThat(record.getPayMonth()).isEqualTo("2026-11");
        assertThat(record.getBasicSalary()).isEqualByComparingTo("100000.00");
        assertThat(record.getHra()).isEqualByComparingTo("50000.00");
        assertThat(record.getSpecialAllowance()).isEqualByComparingTo("80000.00");
        assertThat(record.getGrossEarnings()).isEqualByComparingTo("230000.00");
        assertThat(record.getEpfEmployee12Pct()).isEqualByComparingTo("12000.00");
        assertThat(record.getProfessionalTax()).isEqualByComparingTo("200.00");
        assertThat(record.getTds()).isEqualByComparingTo("34900.00");
        assertThat(record.getTotalDeductions()).isEqualByComparingTo("47100.00");
        assertThat(record.getNetPay()).isEqualByComparingTo("182900.00");
        assertThat(record.getLopDays()).isZero();
        assertThat(record.getPayslipDocId()).isEqualTo("DOC-PAY-1001");
        assertThat(record.getForm16DocId()).isEqualTo("F16-FY2627-1001");
        assertThat(record.getStatus()).isEqualTo("PROCESSED");
        assertThat(record.getCreatedAt()).isNotNull();
    }
}
