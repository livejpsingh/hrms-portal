package com.enterprise.hrms.onboardingdocs.repository;

import com.enterprise.hrms.onboardingdocs.entity.LegalDocument;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Spring Data JPA repository for {@link LegalDocument}.
 */
public interface LegalDocumentRepository extends JpaRepository<LegalDocument, UUID> {

    List<LegalDocument> findByApplicationId(String applicationId);

    Optional<LegalDocument> findByDocId(String docId);

    List<LegalDocument> findAllByOrderByCreatedAtDesc();
}
