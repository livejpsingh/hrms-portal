INSERT INTO pre_onboarding_risk_audit (id, application_id, audit_status, bgv_overall_status, candidate_name, checker_user, cooling_off_flag, created_at, duplicate_pan_flag, jd_match_score, justification, maker_user, requisition_id, risk_level, updated_at)
VALUES
    (gen_random_uuid(), 'APP-2026-001', 'CLEARED', 'GREEN', 'Aarav Sharma', 'USR-2001', false, CURRENT_TIMESTAMP, false, 92, 'Auto-cleared: 92% JD match score, no conflict flags, BGV GREEN.', 'USR-1003', 'REQ-JD-001', 'LOW', CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'APP-2026-002', 'PENDING_CHECKER', 'AMBER', 'Meera Krishnan', NULL, false, CURRENT_TIMESTAMP, false, 74, 'JD match below 80% threshold; awaiting 4-Eyes Checker verification.', 'USR-1003', 'REQ-JD-002', 'MEDIUM', CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'APP-2026-005', 'PENDING_CHECKER', 'RED', 'Rohan Deshmukh', NULL, false, CURRENT_TIMESTAMP, true, 58, 'Duplicate PAN flag raised; awaiting Risk Auditor review.', 'USR-1003', 'REQ-JD-001', 'HIGH', CURRENT_TIMESTAMP)
ON CONFLICT DO NOTHING;
