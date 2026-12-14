package com.enterprise.hrms.timeattendance.config;

import com.enterprise.hrms.timeattendance.entity.TimesheetEntry;
import com.enterprise.hrms.timeattendance.repository.TimesheetEntryRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class TimeDataSeederTest {
    @Test
    void preservesExistingTimesheetsAndAssignsApproversOnlyToApprovedEntries() {
        var entries = mock(TimesheetEntryRepository.class);
        when(entries.findById("TS-2026W49-3088")).thenReturn(Optional.of(new TimesheetEntry()));

        new TimeDataSeeder(entries).run(null);

        var saved = ArgumentCaptor.forClass(TimesheetEntry.class);
        verify(entries, times(3)).save(saved.capture());
        assertThat(saved.getAllValues()).extracting(TimesheetEntry::getTimesheetId)
                .doesNotHaveDuplicates().doesNotContain("TS-2026W49-3088");
        assertThat(saved.getAllValues()).allSatisfy(entry -> {
            assertThat(entry.getPayMonth()).isEqualTo("2026-11");
            if ("APPROVED".equals(entry.getApprovalStatus())) {
                assertThat(entry.getApproverId()).isNotBlank();
            } else {
                assertThat(entry.getApprovalStatus()).isEqualTo("PENDING_MANAGER");
                assertThat(entry.getApproverId()).isNull();
            }
        });
    }
}
