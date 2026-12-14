package com.enterprise.hrms.payroll.config;

import com.enterprise.hrms.payroll.entity.EmployerEntity;
import com.enterprise.hrms.payroll.entity.PayrollRecord;
import com.enterprise.hrms.payroll.repository.EmployerEntityRepository;
import com.enterprise.hrms.payroll.repository.PayrollRecordRepository;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;

/**
 * Idempotently seeds legal employer entities and baseline employee payslips for payroll & statutory views.
 */
@Component
public class PayrollDataSeeder implements ApplicationRunner {

    private final EmployerEntityRepository employerEntityRepository;
    private final PayrollRecordRepository payrollRecordRepository;

    public PayrollDataSeeder(
            EmployerEntityRepository employerEntityRepository,
            PayrollRecordRepository payrollRecordRepository
    ) {
        this.employerEntityRepository = employerEntityRepository;
        this.payrollRecordRepository = payrollRecordRepository;
    }

    @Override
    public void run(ApplicationArguments args) {
        seedEmployer("ENT-01", "NexaTech Cloud Systems Pvt. Ltd.", "BLRN12345E", "AABCN1234F", "BGBNG0045123000");
        seedEmployer("ENT-02", "NexaTech Digital Solutions LLP", "MUMN54321K", "AAFFN5678G", "MHBAN0098765000");
        seedEmployer("TCSL-IN", "Tata Consultancy Services Limited", "MUMT12345E", "AAACT1234A", "MHBAN0000123000");

        seedPayslip(
                "PAY-202611-3088", "PAY-BATCH-202611", "EMP-3088", "Siddharth Verma",
                "100556677889", "ENT-01", "BLRN12345E", "2026-11",
                "80000.00", "32000.00", "48000.00", "160000.00",
                "9600.00", "200.00", "18200.00", "28000.00", "132000.00",
                "DOC-PAY-202611-3088", "F16-FY2627-3088"
        );
        seedPayslip(
                "PAY-202610-3088", "PAY-BATCH-202610", "EMP-3088", "Siddharth Verma",
                "100556677889", "ENT-01", "BLRN12345E", "2026-10",
                "80000.00", "32000.00", "48000.00", "160000.00",
                "9600.00", "200.00", "18200.00", "28000.00", "132000.00",
                "DOC-PAY-202610-3088", "F16-FY2627-3088"
        );
        seedPayslip(
                "PAY-202512-3088", "PAY-BATCH-202512", "EMP-3088", "Siddharth Verma",
                "100556677889", "ENT-01", "BLRN12345E", "2025-12",
                "75000.00", "30000.00", "45000.00", "150000.00",
                "9000.00", "200.00", "15800.00", "25000.00", "125000.00",
                "DOC-PAY-202512-3088", "F16-FY2526-3088"
        );

        seedPayslip(
                "PAY-202611-0001", "PAY-BATCH-202611", "EMP-0001", "Vikramaditya Rao",
                "100112233445", "ENT-01", "BLRN12345E", "2026-11",
                "140000.00", "56000.00", "84000.00", "280000.00",
                "16800.00", "200.00", "48000.00", "65000.00", "215000.00",
                "DOC-PAY-202611-0001", "F16-FY2627-0001"
        );
        seedPayslip(
                "PAY-202512-0001", "PAY-BATCH-202512", "EMP-0001", "Vikramaditya Rao",
                "100112233445", "ENT-01", "BLRN12345E", "2025-12",
                "130000.00", "52000.00", "78000.00", "260000.00",
                "15600.00", "200.00", "44200.00", "60000.00", "200000.00",
                "DOC-PAY-202512-0001", "F16-FY2526-0001"
        );

        seedPayslip(
                "PAY-202611-1001", "PAY-BATCH-202611", "EMP1001", "Arjun Mehta",
                "100987654321", "ENT-01", "BLRN12345E", "2026-11",
                "115000.00", "46000.00", "69000.00", "230000.00",
                "13800.00", "200.00", "33100.00", "47100.00", "182900.00",
                "DOC-PAY-202611-1001", "F16-FY2627-1001"
        );
        seedPayslip(
                "PAY-202611-0102", "PAY-BATCH-202611", "EMP-0102", "Meenakshi Iyer",
                "100223344556", "ENT-01", "BLRN12345E", "2026-11",
                "120000.00", "48000.00", "72000.00", "240000.00",
                "14400.00", "200.00", "36400.00", "51000.00", "189000.00",
                "DOC-PAY-202611-0102", "F16-FY2627-0102"
        );
        seedPayslip(
                "PAY-202611-0205", "PAY-BATCH-202611", "EMP-0205", "Arjun Deshmukh",
                "100334455667", "ENT-01", "BLRN12345E", "2026-11",
                "125000.00", "50000.00", "75000.00", "250000.00",
                "15000.00", "200.00", "39800.00", "55000.00", "195000.00",
                "DOC-PAY-202611-0205", "F16-FY2627-0205"
        );
        seedPayslip(
                "PAY-202611-1024", "PAY-BATCH-202611", "EMP-1024", "Ananya Deshmukh",
                "100443322110", "ENT-02", "MUMN54321K", "2026-11",
                "85000.00", "34000.00", "51000.00", "170000.00",
                "10200.00", "200.00", "20600.00", "31000.00", "139000.00",
                "DOC-PAY-202611-1024", "F16-FY2627-1024"
        );
    }

    private void seedEmployer(
            String employerEntityId,
            String legalName,
            String tan,
            String pan,
            String epfoCode
    ) {
        if (employerEntityRepository.findByEmployerEntityId(employerEntityId).isPresent()) {
            return;
        }
        EmployerEntity entity = new EmployerEntity();
        entity.setEmployerEntityId(employerEntityId);
        entity.setLegalName(legalName);
        entity.setTan(tan);
        entity.setPan(pan);
        entity.setEpfoEstablishmentCode(epfoCode);
        employerEntityRepository.save(entity);
    }

    private void seedPayslip(
            String payrollId,
            String batchId,
            String employeeId,
            String employeeName,
            String uanNumber,
            String employerEntityId,
            String employerTan,
            String payMonth,
            String basicSalary,
            String hra,
            String specialAllowance,
            String grossEarnings,
            String epfEmployee12Pct,
            String professionalTax,
            String tds,
            String totalDeductions,
            String netPay,
            String payslipDocId,
            String form16DocId
    ) {
        List<PayrollRecord> existing = payrollRecordRepository.findByEmployeeIdOrderByPayMonthDesc(employeeId);
        boolean alreadyExists = existing.stream()
                .anyMatch(r -> payrollId.equals(r.getPayrollId()) || payMonth.equals(r.getPayMonth()));
        if (alreadyExists) {
            return;
        }

        PayrollRecord record = new PayrollRecord();
        record.setPayrollId(payrollId);
        record.setBatchId(batchId);
        record.setEmployeeId(employeeId);
        record.setEmployeeName(employeeName);
        record.setUanNumber(uanNumber);
        record.setEmployerEntityId(employerEntityId);
        record.setEmployerTan(employerTan);
        record.setPayMonth(payMonth);
        record.setBasicSalary(new BigDecimal(basicSalary));
        record.setHra(new BigDecimal(hra));
        record.setSpecialAllowance(new BigDecimal(specialAllowance));
        record.setGrossEarnings(new BigDecimal(grossEarnings));
        record.setEpfEmployee12Pct(new BigDecimal(epfEmployee12Pct));
        record.setProfessionalTax(new BigDecimal(professionalTax));
        record.setTds(new BigDecimal(tds));
        record.setTotalDeductions(new BigDecimal(totalDeductions));
        record.setNetPay(new BigDecimal(netPay));
        record.setLopDays(0);
        record.setPayslipDocId(payslipDocId);
        record.setForm16DocId(form16DocId);
        record.setStatus("PROCESSED");
        payrollRecordRepository.save(record);
    }
}
