package com.enterprise.hrms.payroll.controller;

import com.enterprise.hrms.payroll.entity.EmployerEntity;
import com.enterprise.hrms.payroll.entity.PayrollRecord;
import com.enterprise.hrms.payroll.repository.EmployerEntityRepository;
import com.enterprise.hrms.payroll.repository.PayrollRecordRepository;
import com.enterprise.hrms.payroll.service.PayrollCalculationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class PayrollControllerTest {

    private EmployerEntityRepository employerRepository;
    private PayrollRecordRepository payrollRepository;
    private PayrollCalculationService calculationService;
    private PayrollController controller;

    @BeforeEach
    void setUp() {
        employerRepository = mock(EmployerEntityRepository.class);
        payrollRepository = mock(PayrollRecordRepository.class);
        calculationService = new PayrollCalculationService();
        controller = new PayrollController(employerRepository, payrollRepository, calculationService);
    }

    @Test
    void runBatchShouldReturnAcceptedOrNotFound() {
        EmployerEntity entity = new EmployerEntity();
        entity.setEmployerEntityId("TCSL-IN");
        when(employerRepository.findByEmployerEntityId("TCSL-IN")).thenReturn(Optional.of(entity));
        when(payrollRepository.countByEmployerEntityIdAndPayMonth("TCSL-IN", "2026-11")).thenReturn(250L);

        var resp = controller.runBatch(new PayrollController.PayrollBatchRequest("TCSL-IN", "2026-11", false));
        assertThat(resp.getStatusCode()).isEqualTo(HttpStatus.ACCEPTED);
        assertThat(resp.getBody().batchId()).isEqualTo("PAY-BATCH-202611");
        assertThat(resp.getBody().totalEmployees()).isEqualTo(250L);
        assertThat(resp.getBody().status()).isEqualTo("QUEUED_IN_KAFKA");

        when(employerRepository.findByEmployerEntityId("MISSING")).thenReturn(Optional.empty());
        assertThatThrownBy(() -> controller.runBatch(new PayrollController.PayrollBatchRequest("MISSING", "2026-11", false)))
                .isInstanceOf(ResponseStatusException.class);
    }

    @Test
    void getMyPayslipsAndEcrShouldReturnRecordsAndHandleEmptyEcr() {
        PayrollRecord record = new PayrollRecord();
        record.setPayrollId("PAY-202611-1001");
        record.setPayMonth("2026-11");
        record.setEmployeeId("EMP1001");
        record.setEmployeeName("Arjun Mehta");
        record.setUanNumber("100987654321");
        record.setEmployerTan("MUMT12345E");
        record.setBasicSalary(new BigDecimal("100000.00"));
        record.setGrossEarnings(new BigDecimal("230000.00"));
        record.setEpfEmployee12Pct(new BigDecimal("12000.00"));
        record.setTotalDeductions(new BigDecimal("47100.00"));
        record.setNetPay(new BigDecimal("182900.00"));
        record.setPayslipDocId("DOC-PAY-1001");
        record.setForm16DocId("F16-FY2627-1001");

        when(payrollRepository.findByEmployeeIdOrderByPayMonthDesc("EMP1001")).thenReturn(List.of(record));
        when(payrollRepository.findByEmployeeIdAndPayMonthStartingWithOrderByPayMonthDesc("EMP1001", "2026"))
                .thenReturn(List.of(record));

        assertThat(controller.getMyPayslips("EMP1001", null)).hasSize(1);
        var byYear = controller.getMyPayslips("EMP1001", "2026");
        assertThat(byYear).hasSize(1);
        assertThat(byYear.getFirst().netPay()).isEqualByComparingTo("182900.00");

        when(payrollRepository.findByPayMonth("2026-11")).thenReturn(List.of(record));
        var ecrResp = controller.getEcrFile("2026-11");
        assertThat(ecrResp.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(ecrResp.getBody()).contains("100987654321#~#Arjun Mehta");

        when(payrollRepository.findByPayMonth("2026-01")).thenReturn(List.of());
        assertThatThrownBy(() -> controller.getEcrFile("2026-01"))
                .isInstanceOf(ResponseStatusException.class);
    }
}
