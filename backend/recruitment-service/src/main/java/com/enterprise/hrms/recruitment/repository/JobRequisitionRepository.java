package com.enterprise.hrms.recruitment.repository;

import com.enterprise.hrms.recruitment.entity.JobRequisition;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

/**
 * Repository for managing {@link JobRequisition} records in {@code hrms_recruitment_db}.
 */
public interface JobRequisitionRepository extends JpaRepository<JobRequisition, UUID> {

    Optional<JobRequisition> findByRequisitionId(String requisitionId);
}
