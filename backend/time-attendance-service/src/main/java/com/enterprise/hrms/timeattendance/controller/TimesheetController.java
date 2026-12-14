package com.enterprise.hrms.timeattendance.controller;

import com.enterprise.hrms.timeattendance.entity.LeaveRequest;
import com.enterprise.hrms.timeattendance.entity.TimesheetEntry;
import com.enterprise.hrms.timeattendance.repository.LeaveRequestRepository;
import com.enterprise.hrms.timeattendance.repository.TimesheetEntryRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.context.request.RequestAttributes;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.temporal.ChronoUnit;
import java.time.temporal.IsoFields;
import java.util.Arrays;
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
    private static final String DEFAULT_APPROVER_ID = "SYSTEM_APPROVER";
    private static final Set<String> VALID_DECISIONS = Set.of(STATUS_APPROVED, "REJECTED");
    private static final Set<String> TIME_ELEVATED_ROLES = Set.of(
            "ROLE_MANAGER",
            "ROLE_PRODUCT_MANAGER",
            "ROLE_HR_OPS",
            "ROLE_HR_HEAD",
            "ROLE_VP_HEAD",
            "ROLE_PAYROLL_ADMIN",
            "ROLE_FINANCE",
            "ROLE_SUPER_ADMIN"
    );
    private static final Map<String, String> EMAIL_TO_EMPLOYEE_ID = Map.of(
            "admin@hrms.local", "EMP-0001",
            "employee@hrms.local", "EMP-3088",
            "arjun.mehta@hrms.local", "EMP1001",
            "hr.ops@hrms.local", "EMP-1024",
            "hr.head@hrms.local", "EMP-0102",
            "finance@hrms.local", "EMP-0205"
    );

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
        enforceSelfEmployeeSubmission(request.employeeId());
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
     * UI-compatible timesheet submission endpoint returning the persisted {@link TimesheetEntry}.
     */
    @PostMapping("/timesheets")
    public ResponseEntity<TimesheetEntry> submitTimesheetUi(
            @Valid @RequestBody UiSubmitTimesheetRequest request) {
        enforceSelfEmployeeSubmission(request.employeeId());
        LocalDate effectiveWeekStart = request.weekStartDate() != null ? request.weekStartDate() : request.weekStart();
        if (effectiveWeekStart == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "weekStartDate is required");
        }

        TimesheetEntry entry = new TimesheetEntry();
        entry.setTimesheetId(generateTimesheetId(effectiveWeekStart));
        entry.setEmployeeId(request.employeeId().trim());
        entry.setWeekStart(effectiveWeekStart);
        entry.setProjectCode(request.projectCode().trim());
        entry.setBillableHours(request.billableHours() != null ? request.billableHours() : BigDecimal.ZERO);
        entry.setNonBillableHours(request.nonBillableHours() != null ? request.nonBillableHours() : BigDecimal.ZERO);
        entry.setNightShiftDays(request.nightShiftDays() != null ? request.nightShiftDays() : 0);
        entry.setLopDays(request.lopDays() != null ? request.lopDays() : BigDecimal.ZERO);
        entry.setLeaveDays(request.leaveDays() != null ? request.leaveDays() : BigDecimal.ZERO);
        entry.setRemarks(request.remarks() != null && !request.remarks().isBlank() ? request.remarks().trim() : null);
        entry.setApprovalStatus(STATUS_PENDING_MANAGER);
        entry.setPayMonth(YearMonth.from(effectiveWeekStart).toString());

        return ResponseEntity.status(HttpStatus.CREATED).body(timesheetEntryRepository.save(entry));
    }

    /**
     * Lists timesheet entries for the specified employee (or all entries for approval queue when omitted),
     * ordered by week start descending.
     */
    @GetMapping("/timesheets")
    public List<TimesheetEntry> getTimesheets(@RequestParam(required = false) String employeeId) {
        HttpServletRequest httpRequest = currentRequest();
        if (isEmployeeOnly(httpRequest)) {
            String callerEmployeeId = resolveCallerEmployeeId(httpRequest);
            if (employeeId != null && !employeeId.isBlank()) {
                if (callerEmployeeId == null || !callerEmployeeId.equalsIgnoreCase(employeeId.trim())) {
                    throw new ResponseStatusException(
                            HttpStatus.FORBIDDEN, "ROLE_EMPLOYEE is not permitted to view another employee's timesheets");
                }
                return timesheetEntryRepository.findByEmployeeIdOrderByWeekStartDesc(callerEmployeeId);
            }
            if (callerEmployeeId == null) {
                return List.of();
            }
            return timesheetEntryRepository.findByEmployeeIdOrderByWeekStartDesc(callerEmployeeId);
        }
        if (employeeId == null || employeeId.isBlank()) {
            return timesheetEntryRepository.findAllByOrderByWeekStartDesc();
        }
        return timesheetEntryRepository.findByEmployeeIdOrderByWeekStartDesc(employeeId.trim());
    }

    /**
     * Approves or rejects a submitted timesheet entry.
     */
    @PostMapping("/timesheets/{timesheetId}/approve")
    public ResponseEntity<TimesheetEntry> approveTimesheet(
            @PathVariable String timesheetId,
            @Valid @RequestBody ApproveTimesheetRequest request) {
        if (isEmployeeOnly(currentRequest())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "ROLE_EMPLOYEE is not permitted to approve timesheets");
        }
        String decision = request.decision() != null ? request.decision().trim().toUpperCase() : "";
        if (!VALID_DECISIONS.contains(decision)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Decision must be APPROVED or REJECTED");
        }

        TimesheetEntry entry = timesheetEntryRepository.findById(timesheetId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Timesheet not found: " + timesheetId));

        String approverId = request.approverId() != null && !request.approverId().isBlank()
                ? request.approverId().trim()
                : DEFAULT_APPROVER_ID;
        entry.setApprovalStatus(decision);
        entry.setApproverId(approverId);
        if (request.remarks() != null && !request.remarks().isBlank()) {
            entry.setRemarks(request.remarks().trim());
        }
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

    private static void enforceSelfEmployeeSubmission(String submittedEmployeeId) {
        HttpServletRequest httpRequest = currentRequest();
        if (isEmployeeOnly(httpRequest)) {
            String callerEmployeeId = resolveCallerEmployeeId(httpRequest);
            if (callerEmployeeId == null || submittedEmployeeId == null
                    || !callerEmployeeId.equalsIgnoreCase(submittedEmployeeId.trim())) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN, "ROLE_EMPLOYEE is not permitted to submit a timesheet for another employee");
            }
        }
    }

    private static HttpServletRequest currentRequest() {
        RequestAttributes attrs = RequestContextHolder.getRequestAttributes();
        if (attrs instanceof ServletRequestAttributes servletAttrs) {
            return servletAttrs.getRequest();
        }
        return null;
    }

    private static boolean isEmployeeOnly(HttpServletRequest request) {
        if (request == null) {
            return false;
        }
        String rolesHeader = request.getHeader("X-User-Roles");
        if (!StringUtils.hasText(rolesHeader)) {
            return false;
        }
        List<String> roles = Arrays.stream(rolesHeader.split(","))
                .map(String::trim)
                .filter(StringUtils::hasText)
                .map(String::toUpperCase)
                .toList();
        return roles.contains("ROLE_EMPLOYEE") && roles.stream().noneMatch(TIME_ELEVATED_ROLES::contains);
    }

    private static String resolveCallerEmployeeId(HttpServletRequest request) {
        if (request == null) {
            return null;
        }
        String headerEmployeeId = request.getHeader("X-User-Employee-Id");
        if (StringUtils.hasText(headerEmployeeId)) {
            return headerEmployeeId.trim();
        }
        String email = request.getHeader("X-User-Email");
        String userId = request.getHeader("X-User-Id");
        String emailCandidate = StringUtils.hasText(email) ? email.trim()
                : (StringUtils.hasText(userId) && userId.contains("@") ? userId.trim() : null);

        if (emailCandidate != null) {
            String mapped = EMAIL_TO_EMPLOYEE_ID.get(emailCandidate.toLowerCase());
            if (mapped != null) {
                return mapped;
            }
        }
        if (StringUtils.hasText(userId) && !userId.contains("@")) {
            return userId.trim();
        }
        return null;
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

    public record UiSubmitTimesheetRequest(
            @NotBlank String employeeId,
            LocalDate weekStartDate,
            LocalDate weekStart,
            @NotBlank String projectCode,
            BigDecimal billableHours,
            BigDecimal nonBillableHours,
            Integer nightShiftDays,
            BigDecimal lopDays,
            BigDecimal leaveDays,
            String remarks) {
    }

    public record TimesheetSubmitResponse(String timesheetId, String approvalStatus) {
    }

    public record ApproveTimesheetRequest(
            @NotBlank String decision,
            String approverId,
            String remarks) {
        public ApproveTimesheetRequest(String decision, String approverId) {
            this(decision, approverId, null);
        }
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
