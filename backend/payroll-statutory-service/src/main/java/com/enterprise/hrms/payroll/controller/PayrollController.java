package com.enterprise.hrms.payroll.controller;

import com.enterprise.hrms.payroll.entity.PayrollRecord;
import com.enterprise.hrms.payroll.repository.EmployerEntityRepository;
import com.enterprise.hrms.payroll.repository.PayrollRecordRepository;
import com.enterprise.hrms.payroll.service.PayrollCalculationService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.List;

/**
 * REST controller for payroll batch runs, employee payslips, and EPFO ECR generation.
 */
@RestController
@RequestMapping("/api/v1/payroll")
public class PayrollController {

    private final EmployerEntityRepository employerEntityRepository;
    private final PayrollRecordRepository payrollRecordRepository;
    private final PayrollCalculationService calculationService;

    public PayrollController(
            EmployerEntityRepository employerEntityRepository,
            PayrollRecordRepository payrollRecordRepository,
            PayrollCalculationService calculationService
    ) {
        this.employerEntityRepository = employerEntityRepository;
        this.payrollRecordRepository = payrollRecordRepository;
        this.calculationService = calculationService;
    }

    @PostMapping("/batches/run")
    public ResponseEntity<PayrollBatchResponse> runBatch(@Valid @RequestBody PayrollBatchRequest request) {
        employerEntityRepository.findByEmployerEntityId(request.employerEntityId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Employer entity not found: " + request.employerEntityId()));

        String batchId = "PAY-BATCH-" + request.payMonth().replace("-", "");
        long totalEmployees = payrollRecordRepository.countByEmployerEntityIdAndPayMonth(
                request.employerEntityId(), request.payMonth());

        return ResponseEntity.status(HttpStatus.ACCEPTED)
                .body(new PayrollBatchResponse(batchId, totalEmployees, "QUEUED_IN_KAFKA"));
    }

    @GetMapping("/my-payslips")
    public List<PayslipResponse> getMyPayslips(
            @RequestParam(defaultValue = "EMP1001") String employeeId,
            @RequestParam(required = false) String year
    ) {
        List<PayrollRecord> records = StringUtils.hasText(year)
                ? payrollRecordRepository.findByEmployeeIdAndPayMonthStartingWithOrderByPayMonthDesc(employeeId, year)
                : payrollRecordRepository.findByEmployeeIdOrderByPayMonthDesc(employeeId);

        return records.stream()
                .map(r -> new PayslipResponse(
                        r.getPayrollId(),
                        r.getPayMonth(),
                        r.getEmployerTan(),
                        r.getGrossEarnings(),
                        r.getTotalDeductions(),
                        r.getNetPay(),
                        r.getPayslipDocId(),
                        r.getForm16DocId()
                ))
                .toList();
    }

    @GetMapping(value = "/ecr/{payMonth}", produces = MediaType.TEXT_PLAIN_VALUE)
    public ResponseEntity<String> getEcrFile(@PathVariable String payMonth) {
        List<PayrollRecord> records = payrollRecordRepository.findByPayMonth(payMonth);
        if (records.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No payroll records found for payMonth: " + payMonth);
        }
        return ResponseEntity.ok(calculationService.generateEcrFile(records));
    }

    public record PayrollBatchRequest(
            @NotBlank String employerEntityId,
            @NotBlank String payMonth,
            boolean includeForm16
    ) {
    }

    public record PayrollBatchResponse(
            String batchId,
            long totalEmployees,
            String status
    ) {
    }

    public record PayslipResponse(
            String payrollId,
            String payMonth,
            String employerTan,
            BigDecimal grossEarnings,
            BigDecimal totalDeductions,
            BigDecimal netPay,
            String payslipDocId,
            String form16DocId
    ) {
    }
}
