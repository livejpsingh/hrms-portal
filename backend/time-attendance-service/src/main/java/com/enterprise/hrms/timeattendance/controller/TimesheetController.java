package com.enterprise.hrms.timeattendance.controller;

import com.enterprise.hrms.timeattendance.entity.LeaveRequest;
import com.enterprise.hrms.timeattendance.entity.TimesheetEntry;
import com.enterprise.hrms.timeattendance.repository.LeaveRequestRepository;
import com.enterprise.hrms.timeattendance.repository.TimesheetEntryRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.temporal.ChronoUnit;
import java.time.temporal.IsoFields;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * REST controller for timesheet submission, manager approval, leave requests, and payroll cutoff aggregation.
 */
@RestController
@RequestMapping("/api/v1/time")
public class TimesheetController {

    private static final String STATUS_PENDING_MANAGER = "PENDING_MANAGER";
    private static final String STATUS_APPROVED = "APPROVED";
    private static final Set<String> VALID_DECISIONS = Set.of(STATUS_APPROVED, "REJECTED");

    private final TimesheetEntryRepository timesheetEntryRepository;
    private final LeaveRequestRepository leaveRequestRepository;

    public TimesheetController(TimesheetEntryRepository timesheetEntryRepository,
                               LeaveRequestRepository leaveRequestRepository) {
        this.timesheetEntryRepository = timesheetEntryRepository;
        this.leaveRequestRepository = leaveRequestRepository;
    }

    /**
     * Submits a weekly timesheet entry with initial status {@code PENDING_MANAGER}.
     */
    @PostMapping("/timesheets/submit")
    public ResponseEntity<TimesheetSubmitResponse> submitTimesheet(
            @Valid @RequestBody SubmitTimesheetRequest request) {
        TimesheetEntry entry = new TimesheetEntry();
        entry.setTimesheetId(generateTimesheetId(request.weekStart()));
        entry.setEmployeeId(request.employeeId());
        entry.setWeekStart(request.weekStart());
        entry.setProjectCode(request.projectCode());
        entry.setBillableHours(request.billableHours() != null ? request.billableHours() : BigDecimal.ZERO);
        entry.setNonBillableHours(request.nonBillableHours() != null ? request.nonBillableHours() : BigDecimal.ZERO);
        entry.setNightShiftDays(request.nightShiftDays() != null ? request.nightShiftDays() : 0);
        entry.setLopDays(request.lopDays() != null ? request.lopDays() : BigDecimal.ZERO);
        entry.setLeaveType(request.leaveType());
        entry.setApprovalStatus(STATUS_PENDING_MANAGER);
        entry.setPayMonth(request.payMonth() != null && !request.payMonth().isBlank()
                ? request.payMonth()
                : YearMonth.from(request.weekStart()).toString());

        TimesheetEntry saved = timesheetEntryRepository.save(entry);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new TimesheetSubmitResponse(saved.getTimesheetId(), saved.getApprovalStatus()));
    }

    /**
     * Lists timesheet entries for the specified employee, ordered by week start descending.
     */
    @GetMapping("/timesheets")
    public List<TimesheetEntry> getTimesheets(@RequestParam String employeeId) {
        return timesheetEntryRepository.findByEmployeeIdOrderByWeekStartDesc(employeeId);
    }

    /**
     * Approves or rejects a submitted timesheet entry.
     */
    @PostMapping("/timesheets/{timesheetId}/approve")
    public ResponseEntity<TimesheetEntry> approveTimesheet(
            @PathVariable String timesheetId,
            @Valid @RequestBody ApproveTimesheetRequest request) {
        if (!VALID_DECISIONS.contains(request.decision())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Decision must be APPROVED or REJECTED");
        }

        TimesheetEntry entry = timesheetEntryRepository.findById(timesheetId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Timesheet not found: " + timesheetId));

        entry.setApprovalStatus(request.decision());
        entry.setApproverId(request.approverId());
        return ResponseEntity.ok(timesheetEntryRepository.save(entry));
    }

    /**
     * Submits a leave request with initial status {@code PENDING_MANAGER}.
     */
    @PostMapping("/leaves/apply")
    public ResponseEntity<LeaveRequest> applyLeave(@Valid @RequestBody ApplyLeaveRequest request) {
        if (request.endDate().isBefore(request.startDate())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "endDate must not be before startDate");
        }

        BigDecimal days = request.days() != null
                ? request.days()
                : BigDecimal.valueOf(ChronoUnit.DAYS.between(request.startDate(), request.endDate()) + 1);

        LeaveRequest leaveRequest = new LeaveRequest();
        leaveRequest.setEmployeeId(request.employeeId());
        leaveRequest.setLeaveType(request.leaveType());
        leaveRequest.setStartDate(request.startDate());
        leaveRequest.setEndDate(request.endDate());
        leaveRequest.setDays(days);
        leaveRequest.setStatus(STATUS_PENDING_MANAGER);

        return ResponseEntity.status(HttpStatus.CREATED).body(leaveRequestRepository.save(leaveRequest));
    }

    /**
     * Aggregates approved LOP days and night shift days per employee for a given pay month.
     */
    @GetMapping("/payroll-cutoff/{payMonth}")
    public List<PayrollCutoffSummary> getPayrollCutoff(@PathVariable String payMonth) {
        List<TimesheetEntry> approvedEntries =
                timesheetEntryRepository.findByPayMonthAndApprovalStatus(payMonth, STATUS_APPROVED);

        Map<String, PayrollAccumulator> byEmployee = new LinkedHashMap<>();
        for (TimesheetEntry entry : approvedEntries) {
            PayrollAccumulator acc = byEmployee.computeIfAbsent(
                    entry.getEmployeeId(), ignored -> new PayrollAccumulator());
            acc.add(entry.getLopDays(), entry.getNightShiftDays());
        }

        return byEmployee.entrySet().stream()
                .map(e -> new PayrollCutoffSummary(
                        e.getKey(),
                        payMonth,
                        e.getValue().totalLopDays,
                        e.getValue().totalNightShiftDays))
                .toList();
    }

    private static String generateTimesheetId(LocalDate weekStart) {
        int week = weekStart.get(IsoFields.WEEK_OF_WEEK_BASED_YEAR);
        String suffix = UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        return "TS-" + weekStart.getYear() + "W" + String.format("%02d", week) + "-" + suffix;
    }

    private static final class PayrollAccumulator {
        private BigDecimal totalLopDays = BigDecimal.ZERO;
        private int totalNightShiftDays = 0;

        void add(BigDecimal lopDays, int nightShiftDays) {
            if (lopDays != null) {
                this.totalLopDays = this.totalLopDays.add(lopDays);
            }
            this.totalNightShiftDays += nightShiftDays;
        }
    }

    public record SubmitTimesheetRequest(
            @NotBlank String employeeId,
            @NotNull LocalDate weekStart,
            @NotBlank String projectCode,
            BigDecimal billableHours,
            BigDecimal nonBillableHours,
            Integer nightShiftDays,
            BigDecimal lopDays,
            String leaveType,
            String payMonth) {
    }

    public record TimesheetSubmitResponse(String timesheetId, String approvalStatus) {
    }

    public record ApproveTimesheetRequest(
            @NotBlank String decision,
            @NotBlank String approverId) {
    }

    public record ApplyLeaveRequest(
            @NotBlank String employeeId,
            @NotBlank String leaveType,
            @NotNull LocalDate startDate,
            @NotNull LocalDate endDate,
            BigDecimal days) {
    }

    public record PayrollCutoffSummary(
            String employeeId,
            String payMonth,
            BigDecimal totalLopDays,
            int totalNightShiftDays) {
    }
}
