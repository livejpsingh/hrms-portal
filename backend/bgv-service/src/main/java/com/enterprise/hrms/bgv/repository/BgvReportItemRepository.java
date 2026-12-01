package com.enterprise.hrms.bgv.repository;

import com.enterprise.hrms.bgv.entity.BgvReportItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Spring Data JPA repository for {@link BgvReportItem}.
 */
public interface BgvReportItemRepository extends JpaRepository<BgvReportItem, UUID> {

    List<BgvReportItem> findByBgvCaseId(String bgvCaseId);

    Optional<BgvReportItem> findByBgvCaseIdAndCheckType(String bgvCaseId, String checkType);
}
