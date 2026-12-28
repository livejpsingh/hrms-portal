INSERT INTO employees (id, created_at, designation, email, employee_id, employer_entity_id, employment_type, full_name, grade, pan_encrypted, status, uan_number, updated_at)
VALUES
    (gen_random_uuid(), CURRENT_TIMESTAMP, 'Portal Super Admin', 'admin@hrms.local', 'EMP-0001', 'ENT-01', 'FTE', 'Vikramaditya Rao', 'E2', 'VIKRA1234R', 'ACTIVE', '100112233445', CURRENT_TIMESTAMP),
    (gen_random_uuid(), CURRENT_TIMESTAMP, 'Senior Software Engineer', 'employee@hrms.local', 'EMP-3088', 'ENT-01', 'FTE', 'Siddharth Verma', 'C2B', 'SIDDH5678V', 'ACTIVE', '100556677889', CURRENT_TIMESTAMP),
    (gen_random_uuid(), CURRENT_TIMESTAMP, 'Principal Architect', 'arjun.mehta@hrms.local', 'EMP1001', 'ENT-01', 'FTE', 'Arjun Mehta', 'C3A', 'ABCDE1234K', 'ACTIVE', '100987654321', CURRENT_TIMESTAMP),
    (gen_random_uuid(), CURRENT_TIMESTAMP, 'Lead HR Operations', 'hr.ops@hrms.local', 'EMP-1024', 'ENT-02', 'FTE', 'Ananya Deshmukh', 'C2B', 'ANANY9012D', 'ACTIVE', '100443322110', CURRENT_TIMESTAMP),
    (gen_random_uuid(), CURRENT_TIMESTAMP, 'HR Head', 'hr.head@hrms.local', 'EMP-0102', 'ENT-01', 'FTE', 'Meenakshi Iyer', 'E1', 'MEENA3456I', 'ACTIVE', '100223344556', CURRENT_TIMESTAMP),
    (gen_random_uuid(), CURRENT_TIMESTAMP, 'Finance Lead', 'finance@hrms.local', 'EMP-0205', 'ENT-01', 'FTE', 'Arjun Deshmukh', 'E1', 'ARJND7890F', 'ACTIVE', '100334455667', CURRENT_TIMESTAMP),
    (gen_random_uuid(), CURRENT_TIMESTAMP, 'Staff Software Engineer', 'rohan.kulkarni@hrms.local', 'EMP-2041', 'ENT-01', 'FTE', 'Rohan Kulkarni', 'C2B', 'ROHAN4321K', 'ACTIVE', '100667788990', CURRENT_TIMESTAMP)
ON CONFLICT (employee_id) DO UPDATE
SET employer_entity_id = EXCLUDED.employer_entity_id, updated_at = CURRENT_TIMESTAMP
WHERE NULLIF(trim(employees.employer_entity_id), '') IS NULL;

INSERT INTO offboarding_case (id, asset_clearance, case_id, checker_id, employee_id, employee_name, fnf_amount, fnf_status, last_working_day, maker_id, reason, remarks, updated_at)
VALUES
    (gen_random_uuid(), 'CLEARED', 'OFF-401', NULL, 'EMP-2041', 'Rohan Kulkarni', 'INR 1,85,400', 'PENDING_CHECKER', '2027-01-31', NULL, 'Relocation', NULL, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'PENDING', 'OFF-402', NULL, 'EMP-3088', 'Siddharth Verma', 'INR 1,12,000', 'PENDING_CHECKER', '2027-02-15', NULL, 'Higher Studies', NULL, CURRENT_TIMESTAMP)
ON CONFLICT (case_id) DO UPDATE
SET employee_name = EXCLUDED.employee_name, updated_at = CURRENT_TIMESTAMP
WHERE NULLIF(trim(offboarding_case.employee_name), '') IS NULL;

INSERT INTO project_allocations (id, active, allocation_type, client_bgv_cleared, client_code, created_at, employee_id, end_date, project_code, start_date, updated_at)
SELECT seed.*
FROM (VALUES
    (gen_random_uuid(), true, 'INTERNAL', true, 'CORP-SEC', CURRENT_TIMESTAMP, 'EMP-0001', NULL::date, 'PRJ-HRMS-PLATFORM', DATE '2026-01-01', CURRENT_TIMESTAMP),
    (gen_random_uuid(), true, 'BILLABLE', true, 'CITI-US', CURRENT_TIMESTAMP, 'EMP-3088', NULL::date, 'PRJ-CITI-PAY-01', DATE '2026-01-01', CURRENT_TIMESTAMP),
    (gen_random_uuid(), true, 'BILLABLE', true, 'CITI-US', CURRENT_TIMESTAMP, 'EMP1001', NULL::date, 'PRJ-CITI-PAY-01', DATE '2026-01-01', CURRENT_TIMESTAMP),
    (gen_random_uuid(), true, 'INTERNAL', true, 'HR-OPS', CURRENT_TIMESTAMP, 'EMP-1024', NULL::date, 'PRJ-HR-COMPLIANCE', DATE '2026-01-01', CURRENT_TIMESTAMP),
    (gen_random_uuid(), true, 'INTERNAL', true, 'HR-HEAD', CURRENT_TIMESTAMP, 'EMP-0102', NULL::date, 'PRJ-PEOPLE-CULTURE', DATE '2026-01-01', CURRENT_TIMESTAMP),
    (gen_random_uuid(), true, 'INTERNAL', true, 'CORP-FIN', CURRENT_TIMESTAMP, 'EMP-0205', NULL::date, 'PRJ-FIN-STATUTORY', DATE '2026-01-01', CURRENT_TIMESTAMP),
    (gen_random_uuid(), true, 'BILLABLE', true, 'CITI-US', CURRENT_TIMESTAMP, 'EMP-2041', NULL::date, 'PRJ-CITI-PAY-01', DATE '2026-01-01', CURRENT_TIMESTAMP)
) AS seed (id, active, allocation_type, client_bgv_cleared, client_code, created_at, employee_id, end_date, project_code, start_date, updated_at)
WHERE NOT EXISTS (SELECT 1 FROM project_allocations a WHERE a.employee_id = seed.employee_id)
ON CONFLICT DO NOTHING;
