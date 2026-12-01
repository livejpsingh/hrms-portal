package com.enterprise.hrms.employee.entity;

import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class EmployeeEntityTest {

    @Test
    void employeeShouldStoreFieldsAndInvokeLifecycleHooks() {
        Employee emp = new Employee();
        UUID id = UUID.randomUUID();
        emp.setId(id);
        emp.setEmployeeId("EMP1001");
        emp.setEmployerEntityId("TCSL-IN");
        emp.setFullName("Arjun Mehta");
        emp.setEmail("arjun.mehta@enterprise-it.com");
        emp.setEmploymentType("FTE");
        emp.setDesignation("Principal Architect");
        emp.setGrade("C3A");
        emp.setPanNumber("ABCDE1234K");
        emp.setUanNumber("100987654321");
        emp.setStatus("ACTIVE");

        emp.onCreate();
        emp.onUpdate();

        assertThat(emp.getId()).isEqualTo(id);
        assertThat(emp.getEmployeeId()).isEqualTo("EMP1001");
        assertThat(emp.getEmployerEntityId()).isEqualTo("TCSL-IN");
        assertThat(emp.getFullName()).isEqualTo("Arjun Mehta");
        assertThat(emp.getEmail()).isEqualTo("arjun.mehta@enterprise-it.com");
        assertThat(emp.getEmploymentType()).isEqualTo("FTE");
        assertThat(emp.getDesignation()).isEqualTo("Principal Architect");
        assertThat(emp.getGrade()).isEqualTo("C3A");
        assertThat(emp.getPanNumber()).isEqualTo("ABCDE1234K");
        assertThat(emp.getUanNumber()).isEqualTo("100987654321");
        assertThat(emp.getStatus()).isEqualTo("ACTIVE");
        assertThat(emp.getCreatedAt()).isNotNull();
        assertThat(emp.getUpdatedAt()).isNotNull();
    }

    @Test
    void projectAllocationShouldStoreFieldsAndInvokeLifecycleHooks() {
        ProjectAllocation alloc = new ProjectAllocation();
        UUID id = UUID.randomUUID();
        LocalDate start = LocalDate.of(2026, 1, 1);
        LocalDate end = LocalDate.of(2026, 12, 31);

        alloc.setId(id);
        alloc.setEmployeeId("EMP1001");
        alloc.setAllocationType("BILLABLE");
        alloc.setClientCode("CITI-US");
        alloc.setProjectCode("PRJ-CITI-PAY-01");
        alloc.setClientBgvCleared(true);
        alloc.setStartDate(start);
        alloc.setEndDate(end);
        alloc.setActive(true);

        alloc.onCreate();
        alloc.onUpdate();

        assertThat(alloc.getId()).isEqualTo(id);
        assertThat(alloc.getEmployeeId()).isEqualTo("EMP1001");
        assertThat(alloc.getAllocationType()).isEqualTo("BILLABLE");
        assertThat(alloc.getClientCode()).isEqualTo("CITI-US");
        assertThat(alloc.getProjectCode()).isEqualTo("PRJ-CITI-PAY-01");
        assertThat(alloc.isClientBgvCleared()).isTrue();
        assertThat(alloc.getStartDate()).isEqualTo(start);
        assertThat(alloc.getEndDate()).isEqualTo(end);
        assertThat(alloc.isActive()).isTrue();
        assertThat(alloc.getCreatedAt()).isNotNull();
        assertThat(alloc.getUpdatedAt()).isNotNull();
    }
}
