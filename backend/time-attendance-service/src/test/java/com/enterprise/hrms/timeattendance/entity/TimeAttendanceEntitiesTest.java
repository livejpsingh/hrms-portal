package com.enterprise.hrms.timeattendance.entity;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class TimeAttendanceEntitiesTest {

    @Test
    void timesheetEntryGettersAndSetters() {
        TimesheetEntry entry = new TimesheetEntry();
        LocalDate weekStart = LocalDate.of(2026, 11, 23);

        entry.setTimesheetId("TS-2026W48-1001");
        entry.setEmployeeId("EMP1001");
        entry.setWeekStart(weekStart);
        entry.setProjectCode("PRJ-CITI-PAY-01");
        entry.setBillableHours(new BigDecimal("40.00"));
        entry.setNonBillableHours(new BigDecimal("2.00"));
        entry.setNightShiftDays(2);
        entry.setLopDays(new BigDecimal("0.50"));
        entry.setLeaveType("LOP");
        entry.setApprovalStatus("APPROVED");
        entry.setApproverId("MGR2001");
        entry.setPayMonth("2026-11");

        assertThat(entry.getTimesheetId()).isEqualTo("TS-2026W48-1001");
        assertThat(entry.getEmployeeId()).isEqualTo("EMP1001");
        assertThat(entry.getWeekStart()).isEqualTo(weekStart);
        assertThat(entry.getProjectCode()).isEqualTo("PRJ-CITI-PAY-01");
        assertThat(entry.getBillableHours()).isEqualByComparingTo("40.00");
        assertThat(entry.getNonBillableHours()).isEqualByComparingTo("2.00");
        assertThat(entry.getNightShiftDays()).isEqualTo(2);
        assertThat(entry.getLopDays()).isEqualByComparingTo("0.50");
        assertThat(entry.getLeaveType()).isEqualTo("LOP");
        assertThat(entry.getApprovalStatus()).isEqualTo("APPROVED");
        assertThat(entry.getApproverId()).isEqualTo("MGR2001");
        assertThat(entry.getPayMonth()).isEqualTo("2026-11");
    }

    @Test
    void leaveRequestGettersAndSetters() {
        LeaveRequest leave = new LeaveRequest();
        UUID id = UUID.randomUUID();
        LocalDate start = LocalDate.of(2026, 11, 10);
        LocalDate end = LocalDate.of(2026, 11, 12);

        leave.setId(id);
        leave.setEmployeeId("EMP1001");
        leave.setLeaveType("CL");
        leave.setStartDate(start);
        leave.setEndDate(end);
        leave.setDays(new BigDecimal("3.00"));
        leave.setStatus("APPROVED");
        leave.setApproverId("MGR2001");

        assertThat(leave.getId()).isEqualTo(id);
        assertThat(leave.getEmployeeId()).isEqualTo("EMP1001");
        assertThat(leave.getLeaveType()).isEqualTo("CL");
        assertThat(leave.getStartDate()).isEqualTo(start);
        assertThat(leave.getEndDate()).isEqualTo(end);
        assertThat(leave.getDays()).isEqualByComparingTo("3.00");
        assertThat(leave.getStatus()).isEqualTo("APPROVED");
        assertThat(leave.getApproverId()).isEqualTo("MGR2001");
    }
}
