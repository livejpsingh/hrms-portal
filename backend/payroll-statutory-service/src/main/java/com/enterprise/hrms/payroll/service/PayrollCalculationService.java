package com.enterprise.hrms.payroll.service;

import com.enterprise.hrms.payroll.entity.PayrollRecord;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Computes monthly payroll earnings, statutory deductions (EPF 12%, PT, TDS), net pay,
 * and generates EPFO Electronic Challan-cum-Return (ECR) text lines.
 */
@Service
public class PayrollCalculationService {

    private static final BigDecimal EPF_EMPLOYEE_RATE = new BigDecimal("0.12");
    private static final String ECR_DELIMITER = "#~#";

    /**
     * Computes gross earnings, EPF 12% employee contribution, total deductions, and net pay.
     */
    public PayrollBreakdown compute(
            BigDecimal basic,
            BigDecimal hra,
            BigDecimal specialAllowance,
            BigDecimal professionalTax,
            BigDecimal tds
    ) {
        BigDecimal safeBasic = nonNull(basic);
        BigDecimal safeHra = nonNull(hra);
        BigDecimal safeSpecial = nonNull(specialAllowance);
        BigDecimal safePt = nonNull(professionalTax);
        BigDecimal safeTds = nonNull(tds);

        BigDecimal grossEarnings = safeBasic.add(safeHra).add(safeSpecial).setScale(2, RoundingMode.HALF_UP);
        BigDecimal epfEmployee12Pct = safeBasic.multiply(EPF_EMPLOYEE_RATE).setScale(2, RoundingMode.HALF_UP);
        BigDecimal totalDeductions = epfEmployee12Pct.add(safePt).add(safeTds).setScale(2, RoundingMode.HALF_UP);
        BigDecimal netPay = grossEarnings.subtract(totalDeductions).setScale(2, RoundingMode.HALF_UP);

        return new PayrollBreakdown(grossEarnings, epfEmployee12Pct, totalDeductions, netPay);
    }

    /**
     * Generates a single EPFO ECR {@code #~#}-delimited line for a {@link PayrollRecord}.
     */
    public String generateEcrLine(PayrollRecord record) {
        String uan = record.getUanNumber() != null ? record.getUanNumber() : "";
        String name = record.getEmployeeName() != null ? record.getEmployeeName() : record.getEmployeeId();
        BigDecimal gross = nonNull(record.getGrossEarnings()).setScale(0, RoundingMode.HALF_UP);
        BigDecimal epfWages = nonNull(record.getBasicSalary()).setScale(0, RoundingMode.HALF_UP);
        BigDecimal eeShare = nonNull(record.getEpfEmployee12Pct()).setScale(0, RoundingMode.HALF_UP);

        return String.join(
                ECR_DELIMITER,
                uan,
                name,
                gross.toPlainString(),
                epfWages.toPlainString(),
                epfWages.toPlainString(),
                epfWages.toPlainString(),
                eeShare.toPlainString(),
                "0",
                eeShare.toPlainString(),
                String.valueOf(record.getLopDays()),
                "0"
        );
    }

    /**
     * Generates the full EPFO ECR text content for a list of payroll records.
     */
    public String generateEcrFile(List<PayrollRecord> records) {
        return records.stream()
                .map(this::generateEcrLine)
                .collect(Collectors.joining("\n"));
    }

    private BigDecimal nonNull(BigDecimal value) {
        return value != null ? value : BigDecimal.ZERO;
    }

    public record PayrollBreakdown(
            BigDecimal grossEarnings,
            BigDecimal epfEmployee12Pct,
            BigDecimal totalDeductions,
            BigDecimal netPay
    ) {
    }
}
