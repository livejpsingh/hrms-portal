package com.enterprise.hrms.payroll.config;

import com.enterprise.hrms.payroll.entity.EmployerEntity;
import com.enterprise.hrms.payroll.entity.PayrollRecord;
import com.enterprise.hrms.payroll.repository.EmployerEntityRepository;
import com.enterprise.hrms.payroll.repository.PayrollRecordRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class PayrollDataSeederTest {
    @Test
    void seedsBalancedPayslipsWithoutDuplicatingAnExistingEmployeeMonth() {
        var employers = mock(EmployerEntityRepository.class);
        var records = mock(PayrollRecordRepository.class);
        var existing = new PayrollRecord();
        existing.setPayrollId("already-paid");
        existing.setPayMonth("2026-11");
        when(records.findByEmployeeIdOrderByPayMonthDesc("EMP-3088")).thenReturn(List.of(existing));
        when(employers.findByEmployerEntityId("ENT-01")).thenReturn(Optional.of(new EmployerEntity()));

        new PayrollDataSeeder(employers, records).run(null);

        verify(employers, times(2)).save(any(EmployerEntity.class));
        var slips = ArgumentCaptor.forClass(PayrollRecord.class);
        verify(records, times(8)).save(slips.capture());
        assertThat(slips.getAllValues()).allSatisfy(slip -> {
            assertThat(slip.getGrossEarnings().subtract(slip.getTotalDeductions()))
                    .isEqualByComparingTo(slip.getNetPay());
            assertThat(slip.getPayslipDocId()).isNotBlank();
        });
        assertThat(slips.getAllValues()).extracting(s -> s.getEmployeeId() + "/" + s.getPayMonth())
                .doesNotHaveDuplicates().doesNotContain("EMP-3088/2026-11").contains("EMP-3088/2026-10");
    }
}
