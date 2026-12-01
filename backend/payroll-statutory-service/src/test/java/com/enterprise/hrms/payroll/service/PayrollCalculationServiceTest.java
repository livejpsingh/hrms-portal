package com.enterprise.hrms.payroll.service;

import com.enterprise.hrms.payroll.entity.PayrollRecord;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class PayrollCalculationServiceTest {

    private final PayrollCalculationService service = new PayrollCalculationService();

    @Test
    void computeShouldCalculateGrossEpfDeductionsAndNetPay() {
        var breakdown = service.compute(
                new BigDecimal("100000.00"),
                new BigDecimal("50000.00"),
                new BigDecimal("80000.00"),
                new BigDecimal("200.00"),
                new BigDecimal("34900.00")
        );

        assertThat(breakdown.grossEarnings()).isEqualByComparingTo("230000.00");
        assertThat(breakdown.epfEmployee12Pct()).isEqualByComparingTo("12000.00");
        assertThat(breakdown.totalDeductions()).isEqualByComparingTo("47100.00");
        assertThat(breakdown.netPay()).isEqualByComparingTo("182900.00");

        var zeroBreakdown = service.compute(null, null, null, null, null);
        assertThat(zeroBreakdown.grossEarnings()).isEqualByComparingTo("0.00");
        assertThat(zeroBreakdown.netPay()).isEqualByComparingTo("0.00");
    }

    @Test
    void generateEcrFileShouldFormatEpfoLines() {
        PayrollRecord r1 = new PayrollRecord();
        r1.setEmployeeId("EMP1001");
        r1.setEmployeeName("Arjun Mehta");
        r1.setUanNumber("100987654321");
        r1.setBasicSalary(new BigDecimal("100000.00"));
        r1.setGrossEarnings(new BigDecimal("230000.00"));
        r1.setEpfEmployee12Pct(new BigDecimal("12000.00"));
        r1.setLopDays(1);

        PayrollRecord r2 = new PayrollRecord();
        r2.setEmployeeId("EMP1002");
        r2.setBasicSalary(new BigDecimal("50000.00"));
        r2.setGrossEarnings(new BigDecimal("90000.00"));
        r2.setEpfEmployee12Pct(new BigDecimal("6000.00"));
        r2.setLopDays(0);

        String ecr = service.generateEcrFile(List.of(r1, r2));
        assertThat(ecr).contains("100987654321#~#Arjun Mehta#~#230000#~#100000#~#100000#~#100000#~#12000#~#0#~#12000#~#1#~#0");
        assertThat(ecr).contains("#~#EMP1002#~#90000#~#50000");
    }
}
