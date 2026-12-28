-- Backfill only blank attributes on pre-Flyway profiles.
WITH seed (id, avatar_url, created_at, default_dashboard, department, designation, email, employee_id, employer_entity_id, full_name, roles_csv, sso_protocol, updated_at, user_id) AS (
    VALUES
    (gen_random_uuid(), NULL, CURRENT_TIMESTAMP, 'ADMIN', 'Platform & IT Security', 'Portal Super Admin', 'admin@hrms.local', 'EMP-0001', 'ENT-01', 'Vikramaditya Rao', 'ROLE_SUPER_ADMIN', 'OIDC', CURRENT_TIMESTAMP, 'admin@hrms.local'),
    (gen_random_uuid(), NULL, CURRENT_TIMESTAMP, 'EMPLOYEE', 'Cloud Platform', 'Senior Software Engineer', 'employee@hrms.local', 'EMP-3088', 'ENT-01', 'Siddharth Verma', 'ROLE_EMPLOYEE', 'OIDC', CURRENT_TIMESTAMP, 'employee@hrms.local'),
    (gen_random_uuid(), NULL, CURRENT_TIMESTAMP, 'ADMIN', 'People & Culture', 'VP & Head of HR', 'hr.head@hrms.local', 'EMP-0102', 'ENT-01', 'Meenakshi Iyer', 'ROLE_HR_HEAD', 'OIDC', CURRENT_TIMESTAMP, 'hr.head@hrms.local'),
    (gen_random_uuid(), NULL, CURRENT_TIMESTAMP, 'ADMIN', 'Corporate Finance', 'VP Finance & Statutory', 'finance@hrms.local', 'EMP-0205', 'ENT-01', 'Arjun Deshmukh', 'ROLE_FINANCE', 'OIDC', CURRENT_TIMESTAMP, 'finance@hrms.local'),
    (gen_random_uuid(), NULL, CURRENT_TIMESTAMP, 'MANAGER', 'Cloud Architecture', 'Principal Architect', 'arjun.mehta@hrms.local', 'EMP1001', 'ENT-01', 'Arjun Mehta', 'ROLE_MANAGER', 'OIDC', CURRENT_TIMESTAMP, 'arjun.mehta@hrms.local'),
    (gen_random_uuid(), NULL, CURRENT_TIMESTAMP, 'ADMIN', 'HR Operations', 'Lead HR Operations', 'hr.ops@hrms.local', 'EMP-1024', 'ENT-02', 'Ananya Deshmukh', 'ROLE_HR_OPS', 'OIDC', CURRENT_TIMESTAMP, 'hr.ops@hrms.local')
), backfill AS (
    UPDATE user_profile p
    SET employee_id = CASE WHEN NULLIF(trim(p.employee_id), '') IS NULL THEN s.employee_id ELSE p.employee_id END,
        employer_entity_id = CASE WHEN NULLIF(trim(p.employer_entity_id), '') IS NULL THEN s.employer_entity_id ELSE p.employer_entity_id END,
        department = CASE WHEN NULLIF(trim(p.department), '') IS NULL THEN s.department ELSE p.department END,
        designation = CASE WHEN NULLIF(trim(p.designation), '') IS NULL THEN s.designation ELSE p.designation END,
        updated_at = CURRENT_TIMESTAMP
    FROM seed s
    WHERE (p.email = s.email OR p.user_id = s.user_id)
      AND (NULLIF(trim(p.employee_id), '') IS NULL OR NULLIF(trim(p.employer_entity_id), '') IS NULL
        OR NULLIF(trim(p.department), '') IS NULL OR NULLIF(trim(p.designation), '') IS NULL)
)
INSERT INTO user_profile (id, avatar_url, created_at, default_dashboard, department, designation, email, employee_id, employer_entity_id, full_name, roles_csv, sso_protocol, updated_at, user_id)
SELECT * FROM seed
ON CONFLICT DO NOTHING;
