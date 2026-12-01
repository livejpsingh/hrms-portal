package com.enterprise.hrms.employee.repository;

import com.enterprise.hrms.employee.entity.ProjectAllocation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Spring Data JPA repository for {@link ProjectAllocation}.
 */
public interface ProjectAllocationRepository extends JpaRepository<ProjectAllocation, UUID> {

    Optional<ProjectAllocation> findFirstByEmployeeIdAndActiveTrueOrderByCreatedAtDesc(String employeeId);

    List<ProjectAllocation> findByEmployeeId(String employeeId);
}
