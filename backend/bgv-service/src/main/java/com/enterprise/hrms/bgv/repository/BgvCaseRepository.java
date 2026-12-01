package com.enterprise.hrms.bgv.repository;

import com.enterprise.hrms.bgv.entity.BgvCase;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

/**
 * Spring Data JPA repository for {@link BgvCase}.
 */
public interface BgvCaseRepository extends JpaRepository<BgvCase, UUID> {

    Optional<BgvCase> findByApplicationId(String applicationId);

    Optional<BgvCase> findByBgvCaseId(String bgvCaseId);
}
