package com.enterprise.hrms.payroll.repository;

import com.enterprise.hrms.payroll.entity.EmployerEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

/**
 * Spring Data JPA repository for {@link EmployerEntity}.
 */
public interface EmployerEntityRepository extends JpaRepository<EmployerEntity, UUID> {

    Optional<EmployerEntity> findByEmployerEntityId(String employerEntityId);
}
