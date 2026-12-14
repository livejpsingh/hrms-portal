package com.enterprise.hrms.employee.repository;

import com.enterprise.hrms.employee.entity.OffboardingCase;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface OffboardingCaseRepository extends JpaRepository<OffboardingCase, UUID> {
    Optional<OffboardingCase> findByCaseId(String caseId);

    List<OffboardingCase> findByEmployeeId(String employeeId);
}
