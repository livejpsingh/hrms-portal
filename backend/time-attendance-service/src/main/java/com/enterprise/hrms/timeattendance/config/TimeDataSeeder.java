package com.enterprise.hrms.timeattendance.config;

import com.enterprise.hrms.timeattendance.entity.TimesheetEntry;
import com.enterprise.hrms.timeattendance.repository.TimesheetEntryRepository;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Idempotently seeds baseline timesheets for {@code EMP-3088}, {@code EMP-1024}, and {@code EMP-0001} in {@code hrms_time_db}.
 */
@Component
public class TimeDataSeeder implements ApplicationRunner {

    private final TimesheetEntryRepository timesheetEntryRepository;

    public TimeDataSeeder(TimesheetEntryRepository timesheetEntryRepository) {
        this.timesheetEntryRepository = timesheetEntryRepository;
    }

    @Override
    public void run(ApplicationArguments args) {
        List.of(
                entry("TS-2026W48-3088", "EMP-3088", LocalDate.of(2026, 11, 23), "PRJ-CLOUD-PLAT",
                        new BigDecimal("40.00"), new BigDecimal("2.00"), 1, BigDecimal.ZERO, BigDecimal.ZERO,
                        "APPROVED", "EMP-0001", "2026-11", "Cloud platform sprint delivery"),
                entry("TS-2026W49-3088", "EMP-3088", LocalDate.of(2026, 11, 30), "PRJ-CLOUD-PLAT",
                        new BigDecimal("32.00"), new BigDecimal("4.00"), 2, BigDecimal.ZERO, new BigDecimal("1.00"),
                        "PENDING_MANAGER", null, "2026-11", "Includes 2 night-shift deployments and 1 day planned leave"),
                entry("TS-2026W49-1024", "EMP-1024", LocalDate.of(2026, 11, 30), "PRJ-BANK-CLOUD",
                        new BigDecimal("36.00"), BigDecimal.ZERO, 1, new BigDecimal("0.50"), BigDecimal.ZERO,
                        "PENDING_MANAGER", null, "2026-11", "Half-day LOP adjusted"),
                entry("TS-2026W49-0001", "EMP-0001", LocalDate.of(2026, 11, 30), "PRJ-SEC-OPS",
                        new BigDecimal("40.00"), BigDecimal.ZERO, 0, BigDecimal.ZERO, BigDecimal.ZERO,
                        "APPROVED", "EMP-0001", "2026-11", "Platform governance & security review")
        ).forEach(t -> {
            if (timesheetEntryRepository.findById(t.getTimesheetId()).isEmpty()) {
                timesheetEntryRepository.save(t);
            }
        });
    }

    private static TimesheetEntry entry(
            String id, String employeeId, LocalDate weekStart, String projectCode,
            BigDecimal billableHours, BigDecimal nonBillableHours, int nightShiftDays,
            BigDecimal lopDays, BigDecimal leaveDays, String status, String approverId,
            String payMonth, String remarks) {
        TimesheetEntry t = new TimesheetEntry();
        t.setTimesheetId(id);
        t.setEmployeeId(employeeId);
        t.setWeekStart(weekStart);
        t.setProjectCode(projectCode);
        t.setBillableHours(billableHours);
        t.setNonBillableHours(nonBillableHours);
        t.setNightShiftDays(nightShiftDays);
        t.setLopDays(lopDays);
        t.setLeaveDays(leaveDays);
        t.setApprovalStatus(status);
        t.setApproverId(approverId);
        t.setPayMonth(payMonth);
        t.setRemarks(remarks);
        return t;
    }
}
