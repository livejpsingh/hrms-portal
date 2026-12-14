package com.enterprise.hrms.employee.config;

import com.enterprise.hrms.employee.entity.Employee;
import com.enterprise.hrms.employee.entity.OffboardingCase;
import com.enterprise.hrms.employee.entity.ProjectAllocation;
import com.enterprise.hrms.employee.repository.EmployeeRepository;
import com.enterprise.hrms.employee.repository.OffboardingCaseRepository;
import com.enterprise.hrms.employee.repository.ProjectAllocationRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

class EmployeeDataSeederTest {
    @Test
    void seedsActiveEmployeesWithMatchingAllocationsAndPendingCases() {
        var employees = mock(EmployeeRepository.class);
        var allocations = mock(ProjectAllocationRepository.class);
        var cases = mock(OffboardingCaseRepository.class);

        new EmployeeDataSeeder(employees, allocations, cases).run();

        var staff = ArgumentCaptor.forClass(Employee.class);
        var projects = ArgumentCaptor.forClass(ProjectAllocation.class);
        verify(employees, times(7)).save(staff.capture());
        verify(allocations, times(7)).save(projects.capture());
        var ids = staff.getAllValues().stream().map(Employee::getEmployeeId).toList();
        assertThat(ids).doesNotHaveDuplicates().contains("EMP-3088");
        assertThat(projects.getAllValues()).allMatch(ProjectAllocation::isActive)
                .extracting(ProjectAllocation::getEmployeeId).containsExactlyInAnyOrderElementsOf(ids);
        var settlements = ArgumentCaptor.forClass(OffboardingCase.class);
        verify(cases, times(2)).save(settlements.capture());
        assertThat(settlements.getAllValues()).extracting(OffboardingCase::getFnfStatus)
                .containsOnly("PENDING_CHECKER");
    }
}
