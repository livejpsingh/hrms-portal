INSERT INTO cache_policy (id, created_at, description, eviction_strategy, l1_enabled, max_entries, namespace, pii_masked, ttl_seconds, updated_at)
VALUES
    (gen_random_uuid(), CURRENT_TIMESTAMP, 'Employee master profile cache with PII masking', 'REDIS_PUBSUB_BROADCAST', true, 50000, 'emp-profile', true, 900, CURRENT_TIMESTAMP),
    (gen_random_uuid(), CURRENT_TIMESTAMP, 'Keycloak RBAC role and permission matrix cache', 'REDIS_PUBSUB_BROADCAST', true, 10000, 'rbac-permissions', false, 1800, CURRENT_TIMESTAMP),
    (gen_random_uuid(), CURRENT_TIMESTAMP, 'Job requisition and skill matrix cache', 'LRU', true, 10000, 'jd-matrix', false, 1800, CURRENT_TIMESTAMP)
ON CONFLICT DO NOTHING;
