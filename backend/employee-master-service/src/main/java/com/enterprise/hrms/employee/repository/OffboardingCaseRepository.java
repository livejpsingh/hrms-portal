package com.enterprise.hrms.employee.repository;

import com.enterprise.hrms.employee.entity.OffboardingCase;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface OffboardingCaseRepository extends JpaRepository<OffboardingCase, UUID> {
    Optional<OffboardingCase> findByCaseId(String caseId);

    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("select c from OffboardingCase c where c.caseId = ?1")
    Optional<OffboardingCase> lockByCaseId(String caseId);

    List<OffboardingCase> findByEmployeeId(String employeeId);
}
