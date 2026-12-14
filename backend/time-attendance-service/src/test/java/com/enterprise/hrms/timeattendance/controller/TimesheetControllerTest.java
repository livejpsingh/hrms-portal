package com.enterprise.hrms.timeattendance.controller;

import com.enterprise.hrms.timeattendance.entity.LeaveRequest;
import com.enterprise.hrms.timeattendance.entity.TimesheetEntry;
import com.enterprise.hrms.timeattendance.repository.LeaveRequestRepository;
import com.enterprise.hrms.timeattendance.repository.TimesheetEntryRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class TimesheetControllerTest {

    private TimesheetEntryRepository timesheetEntryRepository;
    private LeaveRequestRepository leaveRequestRepository;
    private TimesheetController controller;

    @BeforeEach
    void setUp() {
        timesheetEntryRepository = mock(TimesheetEntryRepository.class);
        leaveRequestRepository = mock(LeaveRequestRepository.class);
        controller = new TimesheetController(timesheetEntryRepository, leaveRequestRepository);
    }

    @Test
    void submitTimesheetWithAllFieldsAndWithDefaults() {
        when(timesheetEntryRepository.save(any(TimesheetEntry.class))).thenAnswer(inv -> inv.getArgument(0));

        var fullReq = new TimesheetController.SubmitTimesheetRequest(
                "EMP1001",
                LocalDate.of(2026, 11, 23),
                "PRJ-CITI-PAY-01",
                new BigDecimal("40.0"),
                new BigDecimal("2.0"),
                2,
                new BigDecimal("0.5"),
                "LOP",
                "2026-11"
        );
        var fullResp = controller.submitTimesheet(fullReq);
        assertThat(fullResp.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(fullResp.getBody()).isNotNull();
        assertThat(fullResp.getBody().timesheetId()).startsWith("TS-2026W48-");
        assertThat(fullResp.getBody().approvalStatus()).isEqualTo("PENDING_MANAGER");

        var minimalReq = new TimesheetController.SubmitTimesheetRequest(
                "EMP1002",
                LocalDate.of(2026, 11, 23),
                "PRJ-INTERNAL",
                null,
                null,
                null,
                null,
                null,
                null
        );
        var minimalResp = controller.submitTimesheet(minimalReq);
        assertThat(minimalResp.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(minimalResp.getBody().approvalStatus()).isEqualTo("PENDING_MANAGER");

        var blankPayMonthReq = new TimesheetController.SubmitTimesheetRequest(
                "EMP1003",
                LocalDate.of(2026, 11, 30),
                "PRJ-INTERNAL",
                null,
                null,
                null,
                null,
                null,
                "   "
        );
        var blankResp = controller.submitTimesheet(blankPayMonthReq);
        assertThat(blankResp.getStatusCode()).isEqualTo(HttpStatus.CREATED);
    }

    @Test
    void getTimesheetsReturnsEmployeeEntries() {
        TimesheetEntry entry = new TimesheetEntry();
        entry.setTimesheetId("TS-2026W48-1001");
        entry.setEmployeeId("EMP1001");
        when(timesheetEntryRepository.findByEmployeeIdOrderByWeekStartDesc("EMP1001"))
                .thenReturn(List.of(entry));
        when(timesheetEntryRepository.findAllByOrderByWeekStartDesc())
                .thenReturn(List.of(entry));

        List<TimesheetEntry> result = controller.getTimesheets("EMP1001");
        assertThat(result).hasSize(1);
        assertThat(result.getFirst().getTimesheetId()).isEqualTo("TS-2026W48-1001");

        assertThat(controller.getTimesheets(null)).hasSize(1);
        assertThat(controller.getTimesheets("   ")).hasSize(1);
    }

    @Test
    void approveTimesheetHandlesApproveRejectInvalidAndNotFound() {
        TimesheetEntry existing = new TimesheetEntry();
        existing.setTimesheetId("TS-2026W48-1001");
        existing.setApprovalStatus("PENDING_MANAGER");

        when(timesheetEntryRepository.findById("TS-2026W48-1001")).thenReturn(Optional.of(existing));
        when(timesheetEntryRepository.save(any(TimesheetEntry.class))).thenAnswer(inv -> inv.getArgument(0));

        var approvedResp = controller.approveTimesheet("TS-2026W48-1001",
                new TimesheetController.ApproveTimesheetRequest("APPROVED", "MGR2001"));
        assertThat(approvedResp.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(approvedResp.getBody().getApprovalStatus()).isEqualTo("APPROVED");
        assertThat(approvedResp.getBody().getApproverId()).isEqualTo("MGR2001");

        var rejectedResp = controller.approveTimesheet("TS-2026W48-1001",
                new TimesheetController.ApproveTimesheetRequest("REJECTED", "MGR2001"));
        assertThat(rejectedResp.getBody().getApprovalStatus()).isEqualTo("REJECTED");

        assertThatThrownBy(() -> controller.approveTimesheet("TS-2026W48-1001",
                new TimesheetController.ApproveTimesheetRequest("INVALID", "MGR2001")))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("APPROVED or REJECTED");

        when(timesheetEntryRepository.findById("MISSING")).thenReturn(Optional.empty());
        assertThatThrownBy(() -> controller.approveTimesheet("MISSING",
                new TimesheetController.ApproveTimesheetRequest("APPROVED", "MGR2001")))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("Timesheet not found");
    }

    @Test
    void applyLeaveComputesDaysAndValidatesDates() {
        when(leaveRequestRepository.save(any(LeaveRequest.class))).thenAnswer(inv -> {
            LeaveRequest saved = inv.getArgument(0);
            saved.setId(UUID.randomUUID());
            return saved;
        });

        var explicitReq = new TimesheetController.ApplyLeaveRequest(
                "EMP1001", "CL",
                LocalDate.of(2026, 11, 10),
                LocalDate.of(2026, 11, 10),
                new BigDecimal("0.5")
        );
        var explicitResp = controller.applyLeave(explicitReq);
        assertThat(explicitResp.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(explicitResp.getBody().getDays()).isEqualByComparingTo("0.5");
        assertThat(explicitResp.getBody().getStatus()).isEqualTo("PENDING_MANAGER");

        var autoDaysReq = new TimesheetController.ApplyLeaveRequest(
                "EMP1001", "SL",
                LocalDate.of(2026, 11, 10),
                LocalDate.of(2026, 11, 12),
                null
        );
        var autoResp = controller.applyLeave(autoDaysReq);
        assertThat(autoResp.getBody().getDays()).isEqualByComparingTo("3");

        var invalidDatesReq = new TimesheetController.ApplyLeaveRequest(
                "EMP1001", "CL",
                LocalDate.of(2026, 11, 12),
                LocalDate.of(2026, 11, 10),
                null
        );
        assertThatThrownBy(() -> controller.applyLeave(invalidDatesReq))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("endDate must not be before startDate");
        verify(leaveRequestRepository, org.mockito.Mockito.times(2)).save(any(LeaveRequest.class));
    }

    @Test
    void getPayrollCutoffAggregatesPerEmployee() {
        TimesheetEntry e1 = new TimesheetEntry();
        e1.setEmployeeId("EMP1001");
        e1.setPayMonth("2026-11");
        e1.setLopDays(new BigDecimal("1.5"));
        e1.setNightShiftDays(2);

        TimesheetEntry e2 = new TimesheetEntry();
        e2.setEmployeeId("EMP1001");
        e2.setPayMonth("2026-11");
        e2.setLopDays(null);
        e2.setNightShiftDays(3);

        TimesheetEntry e3 = new TimesheetEntry();
        e3.setEmployeeId("EMP1002");
        e3.setPayMonth("2026-11");
        e3.setLopDays(new BigDecimal("1.0"));
        e3.setNightShiftDays(0);

        when(timesheetEntryRepository.findByPayMonthAndApprovalStatus("2026-11", "APPROVED"))
                .thenReturn(List.of(e1, e2, e3));

        List<TimesheetController.PayrollCutoffSummary> summaries = controller.getPayrollCutoff("2026-11");
        assertThat(summaries).hasSize(2);
        assertThat(summaries.get(0).employeeId()).isEqualTo("EMP1001");
        assertThat(summaries.get(0).payMonth()).isEqualTo("2026-11");
        assertThat(summaries.get(0).totalLopDays()).isEqualByComparingTo("1.5");
        assertThat(summaries.get(0).totalNightShiftDays()).isEqualTo(5);

        assertThat(summaries.get(1).employeeId()).isEqualTo("EMP1002");
        assertThat(summaries.get(1).totalLopDays()).isEqualByComparingTo("1.0");
        assertThat(summaries.get(1).totalNightShiftDays()).isZero();
    }

    @Test
    void submitTimesheetUiPersistsEntryWithAliasesAndValidatesWeekStart() {
        when(timesheetEntryRepository.save(any(TimesheetEntry.class))).thenAnswer(inv -> inv.getArgument(0));

        var uiReq = new TimesheetController.UiSubmitTimesheetRequest(
                "EMP-3088",
                LocalDate.of(2026, 12, 7),
                null,
                "PRJ-CLOUD-PLAT",
                new BigDecimal("36.0"),
                new BigDecimal("4.0"),
                1,
                BigDecimal.ZERO,
                new BigDecimal("1.0"),
                "Sprint 15"
        );
        var resp = controller.submitTimesheetUi(uiReq);
        assertThat(resp.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(resp.getBody()).isNotNull();
        assertThat(resp.getBody().getEmployeeId()).isEqualTo("EMP-3088");
        assertThat(resp.getBody().getWeekStartDate()).isEqualTo(LocalDate.of(2026, 12, 7));
        assertThat(resp.getBody().getLeaveDays()).isEqualByComparingTo("1.0");
        assertThat(resp.getBody().getRemarks()).isEqualTo("Sprint 15");
        assertThat(resp.getBody().getStatus()).isEqualTo("PENDING_MANAGER");

        var fallbackReq = new TimesheetController.UiSubmitTimesheetRequest(
                "EMP-3088",
                null,
                LocalDate.of(2026, 12, 14),
                "PRJ-CLOUD-PLAT",
                null,
                null,
                null,
                null,
                null,
                "   "
        );
        var fallbackResp = controller.submitTimesheetUi(fallbackReq);
        assertThat(fallbackResp.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(fallbackResp.getBody().getWeekStart()).isEqualTo(LocalDate.of(2026, 12, 14));
        assertThat(fallbackResp.getBody().getLeaveDays()).isEqualByComparingTo("0");
        assertThat(fallbackResp.getBody().getRemarks()).isNull();

        var missingWeekReq = new TimesheetController.UiSubmitTimesheetRequest(
                "EMP-3088", null, null, "PRJ-CLOUD-PLAT",
                null, null, null, null, null, null
        );
        assertThatThrownBy(() -> controller.submitTimesheetUi(missingWeekReq))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("weekStartDate is required");
    }

    @Test
    void approveTimesheetDefaultsBlankApproverAndSavesRemarks() {
        TimesheetEntry existing = new TimesheetEntry();
        existing.setTimesheetId("TS-2026W49-3088");
        existing.setApprovalStatus("PENDING_MANAGER");

        when(timesheetEntryRepository.findById("TS-2026W49-3088")).thenReturn(Optional.of(existing));
        when(timesheetEntryRepository.save(any(TimesheetEntry.class))).thenAnswer(inv -> inv.getArgument(0));

        var resp = controller.approveTimesheet("TS-2026W49-3088",
                new TimesheetController.ApproveTimesheetRequest("APPROVED", "  ", "Approved via UI"));
        assertThat(resp.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(resp.getBody().getApproverId()).isEqualTo("SYSTEM_APPROVER");
        assertThat(resp.getBody().getRemarks()).isEqualTo("Approved via UI");
    }
}
