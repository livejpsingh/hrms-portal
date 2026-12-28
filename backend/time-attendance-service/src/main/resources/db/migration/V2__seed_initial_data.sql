INSERT INTO timesheet_entry (timesheet_id, approval_status, approver_id, billable_hours, employee_id, leave_days, leave_type, lop_days, night_shift_days, non_billable_hours, pay_month, project_code, remarks, week_start)
VALUES
    ('TS-2026W48-3088', 'APPROVED', 'EMP-0001', 40.00, 'EMP-3088', 0.00, NULL, 0.00, 1, 2.00, '2026-11', 'PRJ-CLOUD-PLAT', 'Cloud platform sprint delivery', DATE '2026-11-23'),
    ('TS-2026W49-3088', 'PENDING_MANAGER', NULL, 32.00, 'EMP-3088', 1.00, NULL, 0.00, 2, 4.00, '2026-11', 'PRJ-CLOUD-PLAT', 'Includes 2 night-shift deployments and 1 day planned leave', DATE '2026-11-30'),
    ('TS-2026W49-1024', 'PENDING_MANAGER', NULL, 36.00, 'EMP-1024', 0.00, NULL, 0.50, 1, 0.00, '2026-11', 'PRJ-BANK-CLOUD', 'Half-day LOP adjusted', DATE '2026-11-30'),
    ('TS-2026W49-0001', 'APPROVED', 'EMP-0001', 40.00, 'EMP-0001', 0.00, NULL, 0.00, 0, 0.00, '2026-11', 'PRJ-SEC-OPS', 'Platform governance & security review', DATE '2026-11-30')
ON CONFLICT DO NOTHING;
