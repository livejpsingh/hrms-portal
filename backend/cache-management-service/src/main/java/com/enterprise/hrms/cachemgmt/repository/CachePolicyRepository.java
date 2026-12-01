package com.enterprise.hrms.cachemgmt.repository;

import com.enterprise.hrms.cachemgmt.entity.CachePolicy;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

/**
 * Repository for managing {@link CachePolicy} records in {@code hrms_cache_meta_db}.
 */
public interface CachePolicyRepository extends JpaRepository<CachePolicy, UUID> {

    Optional<CachePolicy> findByNamespace(String namespace);

    void deleteByNamespace(String namespace);
}
