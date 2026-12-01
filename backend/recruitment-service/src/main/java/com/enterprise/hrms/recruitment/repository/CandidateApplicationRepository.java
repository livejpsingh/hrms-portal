package com.enterprise.hrms.recruitment.repository;

import com.enterprise.hrms.recruitment.entity.CandidateApplication;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Repository for managing {@link CandidateApplication} records in {@code hrms_recruitment_db}.
 */
public interface CandidateApplicationRepository extends JpaRepository<CandidateApplication, UUID> {

    Optional<CandidateApplication> findByApplicationId(String applicationId);

    List<CandidateApplication> findByRequisitionId(String requisitionId);
}
