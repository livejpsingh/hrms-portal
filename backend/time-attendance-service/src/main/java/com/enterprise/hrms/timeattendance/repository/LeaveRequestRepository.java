package com.enterprise.hrms.timeattendance.repository;

import com.enterprise.hrms.timeattendance.entity.LeaveRequest;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

/**
 * Spring Data JPA repository for {@link LeaveRequest}.
 */
public interface LeaveRequestRepository extends JpaRepository<LeaveRequest, UUID> {

    List<LeaveRequest> findByEmployeeId(String employeeId);
}
