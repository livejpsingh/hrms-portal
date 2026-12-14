package com.enterprise.hrms.cachemgmt.config;

import com.enterprise.hrms.cachemgmt.entity.CachePolicy;
import com.enterprise.hrms.cachemgmt.repository.CachePolicyRepository;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Idempotently seeds baseline governed cache namespace policies on startup.
 */
@Component
public class CacheDataSeeder implements ApplicationRunner {

    private final CachePolicyRepository policyRepository;

    public CacheDataSeeder(CachePolicyRepository policyRepository) {
        this.policyRepository = policyRepository;
    }

    @Override
    public void run(ApplicationArguments args) {
        List.of(
                policy("emp-profile", 900L, 50_000L, "REDIS_PUBSUB_BROADCAST", true, true,
                        "Employee master profile cache with PII masking"),
                policy("rbac-permissions", 1800L, 10_000L, "REDIS_PUBSUB_BROADCAST", true, false,
                        "Keycloak RBAC role and permission matrix cache"),
                policy("jd-matrix", 1800L, 10_000L, "LRU", true, false,
                        "Job requisition and skill matrix cache")
        ).forEach(p -> {
            if (policyRepository.findByNamespace(p.getNamespace()).isEmpty()) {
                policyRepository.save(p);
            }
        });
    }

    private static CachePolicy policy(
            String namespace,
            long ttlSeconds,
            long maxEntries,
            String evictionStrategy,
            boolean l1Enabled,
            boolean piiMasked,
            String description
    ) {
        CachePolicy p = new CachePolicy();
        p.setNamespace(namespace);
        p.setTtlSeconds(ttlSeconds);
        p.setMaxEntries(maxEntries);
        p.setEvictionStrategy(evictionStrategy);
        p.setL1Enabled(l1Enabled);
        p.setPiiMasked(piiMasked);
        p.setDescription(description);
        return p;
    }
}
