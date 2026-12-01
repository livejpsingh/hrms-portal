package com.enterprise.hrms.riskaudit.repository;

import com.enterprise.hrms.riskaudit.entity.PreOnboardingRiskAudit;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

/**
 * Spring Data JPA repository for {@link PreOnboardingRiskAudit}.
 */
public interface PreOnboardingRiskAuditRepository extends JpaRepository<PreOnboardingRiskAudit, UUID> {

    Optional<PreOnboardingRiskAudit> findByApplicationId(String applicationId);

    Page<PreOnboardingRiskAudit> findByAuditStatus(String auditStatus, Pageable pageable);
}
