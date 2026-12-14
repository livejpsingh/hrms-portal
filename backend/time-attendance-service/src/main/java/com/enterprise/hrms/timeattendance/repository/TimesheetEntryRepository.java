package com.enterprise.hrms.timeattendance.repository;

import com.enterprise.hrms.timeattendance.entity.TimesheetEntry;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

/**
 * Spring Data JPA repository for {@link TimesheetEntry}.
 */
public interface TimesheetEntryRepository extends JpaRepository<TimesheetEntry, String> {

    List<TimesheetEntry> findByEmployeeIdOrderByWeekStartDesc(String employeeId);

    List<TimesheetEntry> findAllByOrderByWeekStartDesc();

    List<TimesheetEntry> findByPayMonthAndApprovalStatus(String payMonth, String approvalStatus);
}
