package com.enterprise.hrms.employee.config;

import com.enterprise.hrms.employee.entity.Employee;
import com.enterprise.hrms.employee.entity.OffboardingCase;
import com.enterprise.hrms.employee.entity.ProjectAllocation;
import com.enterprise.hrms.employee.repository.EmployeeRepository;
import com.enterprise.hrms.employee.repository.OffboardingCaseRepository;
import com.enterprise.hrms.employee.repository.ProjectAllocationRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.LocalDate;

/**
 * Idempotently seeds baseline employee master, project allocation, and offboarding records.
 */
@Component
public class EmployeeDataSeeder implements CommandLineRunner {

    private final EmployeeRepository employeeRepository;
    private final ProjectAllocationRepository allocationRepository;
    private final OffboardingCaseRepository offboardingCaseRepository;

    public EmployeeDataSeeder(
            EmployeeRepository employeeRepository,
            ProjectAllocationRepository allocationRepository,
            OffboardingCaseRepository offboardingCaseRepository
    ) {
        this.employeeRepository = employeeRepository;
        this.allocationRepository = allocationRepository;
        this.offboardingCaseRepository = offboardingCaseRepository;
    }

    @Override
    public void run(String... args) {
        seedEmployee(
                "EMP-0001", "ENT-01", "Vikramaditya Rao", "admin@hrms.local",
                "Portal Super Admin", "E2", "VIKRA1234R", "100112233445",
                "INTERNAL", "CORP-SEC", "PRJ-HRMS-PLATFORM", true
        );
        seedEmployee(
                "EMP-3088", "ENT-01", "Siddharth Verma", "employee@hrms.local",
                "Senior Software Engineer", "C2B", "SIDDH5678V", "100556677889",
                "BILLABLE", "CITI-US", "PRJ-CITI-PAY-01", true
        );
        seedEmployee(
                "EMP1001", "ENT-01", "Arjun Mehta", "arjun.mehta@hrms.local",
                "Principal Architect", "C3A", "ABCDE1234K", "100987654321",
                "BILLABLE", "CITI-US", "PRJ-CITI-PAY-01", true
        );
        seedEmployee(
                "EMP-1024", "ENT-02", "Ananya Deshmukh", "hr.ops@hrms.local",
                "Lead HR Operations", "C2B", "ANANY9012D", "100443322110",
                "INTERNAL", "HR-OPS", "PRJ-HR-COMPLIANCE", true
        );
        seedEmployee(
                "EMP-0102", "ENT-01", "Meenakshi Iyer", "hr.head@hrms.local",
                "HR Head", "E1", "MEENA3456I", "100223344556",
                "INTERNAL", "HR-HEAD", "PRJ-PEOPLE-CULTURE", true
        );
        seedEmployee(
                "EMP-0205", "ENT-01", "Arjun Deshmukh", "finance@hrms.local",
                "Finance Lead", "E1", "ARJND7890F", "100334455667",
                "INTERNAL", "CORP-FIN", "PRJ-FIN-STATUTORY", true
        );
        seedEmployee(
                "EMP-2041", "ENT-01", "Rohan Kulkarni", "rohan.kulkarni@hrms.local",
                "Staff Software Engineer", "C2B", "ROHAN4321K", "100667788990",
                "BILLABLE", "CITI-US", "PRJ-CITI-PAY-01", true
        );

        seedOffboardingCase(
                "OFF-401",
                "EMP-2041",
                "Rohan Kulkarni",
                "2027-01-31",
                "Relocation",
                "CLEARED",
                "PENDING_CHECKER",
                "INR 1,85,400"
        );
        seedOffboardingCase(
                "OFF-402",
                "EMP-3088",
                "Siddharth Verma",
                "2027-02-15",
                "Higher Studies",
                "PENDING",
                "PENDING_CHECKER",
                "INR 1,12,000"
        );
    }

    private void seedEmployee(
            String employeeId,
            String employerEntityId,
            String fullName,
            String email,
            String designation,
            String grade,
            String panNumber,
            String uanNumber,
            String allocationType,
            String clientCode,
            String projectCode,
            boolean clientBgvCleared
    ) {
        Employee existing = employeeRepository.findByEmployeeId(employeeId).orElse(null);
        if (existing == null) {
            Employee employee = new Employee();
            employee.setEmployeeId(employeeId);
            employee.setEmployerEntityId(employerEntityId);
            employee.setFullName(fullName);
            employee.setEmail(email);
            employee.setEmploymentType("FTE");
            employee.setDesignation(designation);
            employee.setGrade(grade);
            employee.setPanNumber(panNumber);
            employee.setUanNumber(uanNumber);
            employee.setStatus("ACTIVE");
            employeeRepository.save(employee);
        } else if (!employerEntityId.equals(existing.getEmployerEntityId())) {
            existing.setEmployerEntityId(employerEntityId);
            employeeRepository.save(existing);
        }

        if (allocationRepository.findByEmployeeId(employeeId).isEmpty()) {
            ProjectAllocation allocation = new ProjectAllocation();
            allocation.setEmployeeId(employeeId);
            allocation.setAllocationType(allocationType);
            allocation.setClientCode(clientCode);
            allocation.setProjectCode(projectCode);
            allocation.setClientBgvCleared(clientBgvCleared);
            allocation.setStartDate(LocalDate.of(2026, 1, 1));
            allocation.setActive(true);
            allocationRepository.save(allocation);
        }
    }

    private void seedOffboardingCase(
            String caseId,
            String employeeId,
            String employeeName,
            String lastWorkingDay,
            String reason,
            String assetClearance,
            String fnfStatus,
            String fnfAmount
    ) {
        OffboardingCase existing = offboardingCaseRepository.findByCaseId(caseId).orElse(null);
        if (existing != null) {
            if (!employeeName.equals(existing.getEmployeeName())) {
                existing.setEmployeeName(employeeName);
                existing.setUpdatedAt(Instant.now());
                offboardingCaseRepository.save(existing);
            }
            return;
        }
        OffboardingCase entity = new OffboardingCase();
        entity.setCaseId(caseId);
        entity.setEmployeeId(employeeId);
        entity.setEmployeeName(employeeName);
        entity.setLastWorkingDay(lastWorkingDay);
        entity.setReason(reason);
        entity.setAssetClearance(assetClearance);
        entity.setFnfStatus(fnfStatus);
        entity.setFnfAmount(fnfAmount);
        entity.setUpdatedAt(Instant.now());
        offboardingCaseRepository.save(entity);
    }
}
