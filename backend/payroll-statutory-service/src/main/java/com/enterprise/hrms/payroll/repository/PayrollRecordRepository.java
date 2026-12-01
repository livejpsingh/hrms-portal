package com.enterprise.hrms.payroll.repository;

import com.enterprise.hrms.payroll.entity.PayrollRecord;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

/**
 * Spring Data JPA repository for {@link PayrollRecord}.
 */
public interface PayrollRecordRepository extends JpaRepository<PayrollRecord, UUID> {

    List<PayrollRecord> findByEmployeeIdOrderByPayMonthDesc(String employeeId);

    List<PayrollRecord> findByEmployeeIdAndPayMonthStartingWithOrderByPayMonthDesc(String employeeId, String yearPrefix);

    List<PayrollRecord> findByPayMonth(String payMonth);

    long countByEmployerEntityIdAndPayMonth(String employerEntityId, String payMonth);
}
