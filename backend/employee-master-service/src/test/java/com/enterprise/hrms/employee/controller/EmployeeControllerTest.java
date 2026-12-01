package com.enterprise.hrms.employee.controller;

import com.enterprise.hrms.cache.HrmsCacheClient;
import com.enterprise.hrms.employee.entity.Employee;
import com.enterprise.hrms.employee.entity.ProjectAllocation;
import com.enterprise.hrms.employee.repository.EmployeeRepository;
import com.enterprise.hrms.employee.repository.ProjectAllocationRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;
import java.util.function.Supplier;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class EmployeeControllerTest {

    private EmployeeRepository employeeRepository;
    private ProjectAllocationRepository allocationRepository;
    private HrmsCacheClient cacheClient;
    private EmployeeController controller;

    @BeforeEach
    void setUp() {
        employeeRepository = mock(EmployeeRepository.class);
        allocationRepository = mock(ProjectAllocationRepository.class);
        cacheClient = mock(HrmsCacheClient.class);
        controller = new EmployeeController(employeeRepository, allocationRepository, cacheClient);
    }

    @SuppressWarnings("unchecked")
    @Test
    void getAndListEmployeesShouldReturnMaskedPanAndHandleNotFound() {
        Employee emp = buildSampleEmployee("EMP1001", "ABCDE1234K");
        ProjectAllocation alloc = new ProjectAllocation();
        alloc.setEmployeeId("EMP1001");
        alloc.setAllocationType("BILLABLE");
        alloc.setClientCode("CITI-US");
        alloc.setProjectCode("PRJ-CITI-PAY-01");
        alloc.setClientBgvCleared(true);

        when(employeeRepository.findByEmployeeId("EMP1001")).thenReturn(Optional.of(emp));
        when(allocationRepository.findFirstByEmployeeIdAndActiveTrueOrderByCreatedAtDesc("EMP1001"))
                .thenReturn(Optional.of(alloc));
        when(cacheClient.getOrLoad(eq("emp-profile"), eq("default"), eq("EMP1001"), eq(EmployeeController.EmployeeResponse.class), any()))
                .thenAnswer(inv -> ((Supplier<EmployeeController.EmployeeResponse>) inv.getArgument(4)).get());

        var response = controller.getEmployee("EMP1001");
        assertThat(response.panMasked()).isEqualTo("ABCDE****K");
        assertThat(response.allocation()).isNotNull();
        assertThat(response.allocation().clientCode()).isEqualTo("CITI-US");

        when(employeeRepository.findByEmployeeId("MISSING")).thenReturn(Optional.empty());
        when(cacheClient.getOrLoad(eq("emp-profile"), eq("default"), eq("MISSING"), eq(EmployeeController.EmployeeResponse.class), any()))
                .thenAnswer(inv -> ((Supplier<EmployeeController.EmployeeResponse>) inv.getArgument(4)).get());
        assertThatThrownBy(() -> controller.getEmployee("MISSING"))
                .isInstanceOf(ResponseStatusException.class);

        when(employeeRepository.findAll()).thenReturn(List.of(emp));
        assertThat(controller.listEmployees()).hasSize(1);
    }

    @Test
    void createEmployeeShouldPersistAndEvictCache() {
        when(employeeRepository.existsByEmployeeId("EMP1001")).thenReturn(true);
        var dupReq = new EmployeeController.CreateEmployeeRequest(
                "EMP1001", "TCSL-IN", "Arjun Mehta", null, null, null, null, "ABCDE1234K", "100987654321", null);
        assertThatThrownBy(() -> controller.createEmployee(dupReq))
                .isInstanceOf(ResponseStatusException.class);

        when(employeeRepository.existsByEmployeeId("EMP1002")).thenReturn(false);
        when(employeeRepository.save(any(Employee.class))).thenAnswer(inv -> inv.getArgument(0));
        when(allocationRepository.findFirstByEmployeeIdAndActiveTrueOrderByCreatedAtDesc("EMP1002"))
                .thenReturn(Optional.empty());

        var allocSummary = new EmployeeController.AllocationSummary("BILLABLE", "CITI-US", "PRJ-01", true);
        var reqWithAlloc = new EmployeeController.CreateEmployeeRequest(
                "EMP1002", "TCSL-IN", "Meera Krishnan", "meera@enterprise.com", "CONTRACTOR",
                "Lead", "C2", "XYZAB5678P", "100987654322", allocSummary);

        var created = controller.createEmployee(reqWithAlloc);
        assertThat(created.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(created.getBody().panMasked()).isEqualTo("XYZAB****P");
        verify(allocationRepository).save(any(ProjectAllocation.class));
        verify(cacheClient).evict("emp-profile", "default", "EMP1002");

        var reqMinimal = new EmployeeController.CreateEmployeeRequest(
                "EMP1003", "TCSL-IN", "Ravi Kumar", null, "", null, null, "SHORT", null, null);
        when(employeeRepository.existsByEmployeeId("EMP1003")).thenReturn(false);
        when(allocationRepository.findFirstByEmployeeIdAndActiveTrueOrderByCreatedAtDesc("EMP1003"))
                .thenReturn(Optional.empty());
        var createdMin = controller.createEmployee(reqMinimal);
        assertThat(createdMin.getBody().employmentType()).isEqualTo("FTE");
        assertThat(createdMin.getBody().panMasked()).isEqualTo("****");
        assertThat(EmployeeController.maskPan(null)).isEqualTo("****");
    }

    @Test
    void unmaskPiiShouldReturnUnmaskedValueAndAuditEventId() {
        Employee emp = buildSampleEmployee("EMP1001", "ABCDE1234K");
        when(employeeRepository.findByEmployeeId("EMP1001")).thenReturn(Optional.of(emp));

        var panResp = controller.unmaskPii("EMP1001", new EmployeeController.PiiUnmaskRequest("pan", "Form 16 check"));
        assertThat(panResp.field()).isEqualTo("PAN");
        assertThat(panResp.value()).isEqualTo("ABCDE1234K");
        assertThat(panResp.auditEventId()).startsWith("evt-");

        var uanResp = controller.unmaskPii("EMP1001", new EmployeeController.PiiUnmaskRequest("UAN", "EPFO check"));
        assertThat(uanResp.value()).isEqualTo("100987654321");

        assertThatThrownBy(() -> controller.unmaskPii("EMP1001", new EmployeeController.PiiUnmaskRequest("PASSPORT", "Check")))
                .isInstanceOf(ResponseStatusException.class);

        when(employeeRepository.findByEmployeeId("MISSING")).thenReturn(Optional.empty());
        assertThatThrownBy(() -> controller.unmaskPii("MISSING", new EmployeeController.PiiUnmaskRequest("PAN", "Check")))
                .isInstanceOf(ResponseStatusException.class);
    }

    private Employee buildSampleEmployee(String employeeId, String pan) {
        Employee emp = new Employee();
        emp.setEmployeeId(employeeId);
        emp.setEmployerEntityId("TCSL-IN");
        emp.setFullName("Arjun Mehta");
        emp.setEmploymentType("FTE");
        emp.setDesignation("Principal Architect");
        emp.setGrade("C3A");
        emp.setPanNumber(pan);
        emp.setUanNumber("100987654321");
        return emp;
    }
}
