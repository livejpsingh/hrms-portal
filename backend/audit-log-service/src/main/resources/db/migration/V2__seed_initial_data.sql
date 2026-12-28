INSERT INTO audit_logs (audit_id, action, actor_id, actor_roles, correlation_id, created_at, diff_json, entity_id, entity_type, service_name)
SELECT seed.*
FROM (VALUES
    (gen_random_uuid(), 'CHECKER_APPROVED_WITH_EXCEPTION', 'USR-1004', 'ROLE_RISK_AUDITOR', 'EVT-2026-9910', CURRENT_TIMESTAMP, '{"eventRef":"EVT-2026-9910","decision":"APPROVED_WITH_EXCEPTION"}', 'APP-2026-002', 'APPLICATION', 'risk-audit-service'),
    (gen_random_uuid(), 'BASELINE_AUDIT_CHECK', 'admin@hrms.local', 'ROLE_SUPER_ADMIN', 'EVT-2026-9911', CURRENT_TIMESTAMP, '{"eventRef":"EVT-2026-9911","status":"COMPLIANT"}', 'EMP-0001', 'EMPLOYEE', 'employee-master-service'),
    (gen_random_uuid(), 'LEGAL_PACKET_GENERATED', 'USR-1002', 'ROLE_HR_OPS', 'EVT-2026-9912', CURRENT_TIMESTAMP, '{"eventRef":"EVT-2026-9912","docCount":3}', 'APP-2026-001', 'APPLICATION', 'onboarding-docs-service')
) AS seed (audit_id, action, actor_id, actor_roles, correlation_id, created_at, diff_json, entity_id, entity_type, service_name)
WHERE NOT EXISTS (SELECT 1 FROM audit_logs)
ON CONFLICT DO NOTHING;
