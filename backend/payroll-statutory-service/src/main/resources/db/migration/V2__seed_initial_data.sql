INSERT INTO employer_entities (id, created_at, employer_entity_id, epfo_establishment_code, legal_name, pan, tan, updated_at)
VALUES
    (gen_random_uuid(), CURRENT_TIMESTAMP, 'ENT-01', 'BGBNG0045123000', 'NexaTech Cloud Systems Pvt. Ltd.', 'AABCN1234F', 'BLRN12345E', CURRENT_TIMESTAMP),
    (gen_random_uuid(), CURRENT_TIMESTAMP, 'ENT-02', 'MHBAN0098765000', 'NexaTech Digital Solutions LLP', 'AAFFN5678G', 'MUMN54321K', CURRENT_TIMESTAMP),
    (gen_random_uuid(), CURRENT_TIMESTAMP, 'TCSL-IN', 'MHBAN0000123000', 'Tata Consultancy Services Limited', 'AAACT1234A', 'MUMT12345E', CURRENT_TIMESTAMP)
ON CONFLICT DO NOTHING;

INSERT INTO payroll_records (id, basic_salary, batch_id, created_at, employee_id, employee_name, employer_entity_id, employer_tan, epf_employee_12_pct, form16_doc_id, gross_earnings, hra, lop_days, net_pay, pay_month, payroll_id, payslip_doc_id, professional_tax, special_allowance, status, tds, total_deductions, uan_number)
SELECT seed.*
FROM (VALUES
    (gen_random_uuid(), 80000.00, 'PAY-BATCH-202611', CURRENT_TIMESTAMP, 'EMP-3088', 'Siddharth Verma', 'ENT-01', 'BLRN12345E', 9600.00, 'F16-FY2627-3088', 160000.00, 32000.00, 0, 132000.00, '2026-11', 'PAY-202611-3088', 'DOC-PAY-202611-3088', 200.00, 48000.00, 'PROCESSED', 18200.00, 28000.00, '100556677889'),
    (gen_random_uuid(), 80000.00, 'PAY-BATCH-202610', CURRENT_TIMESTAMP, 'EMP-3088', 'Siddharth Verma', 'ENT-01', 'BLRN12345E', 9600.00, 'F16-FY2627-3088', 160000.00, 32000.00, 0, 132000.00, '2026-10', 'PAY-202610-3088', 'DOC-PAY-202610-3088', 200.00, 48000.00, 'PROCESSED', 18200.00, 28000.00, '100556677889'),
    (gen_random_uuid(), 75000.00, 'PAY-BATCH-202512', CURRENT_TIMESTAMP, 'EMP-3088', 'Siddharth Verma', 'ENT-01', 'BLRN12345E', 9000.00, 'F16-FY2526-3088', 150000.00, 30000.00, 0, 125000.00, '2025-12', 'PAY-202512-3088', 'DOC-PAY-202512-3088', 200.00, 45000.00, 'PROCESSED', 15800.00, 25000.00, '100556677889'),
    (gen_random_uuid(), 140000.00, 'PAY-BATCH-202611', CURRENT_TIMESTAMP, 'EMP-0001', 'Vikramaditya Rao', 'ENT-01', 'BLRN12345E', 16800.00, 'F16-FY2627-0001', 280000.00, 56000.00, 0, 215000.00, '2026-11', 'PAY-202611-0001', 'DOC-PAY-202611-0001', 200.00, 84000.00, 'PROCESSED', 48000.00, 65000.00, '100112233445'),
    (gen_random_uuid(), 130000.00, 'PAY-BATCH-202512', CURRENT_TIMESTAMP, 'EMP-0001', 'Vikramaditya Rao', 'ENT-01', 'BLRN12345E', 15600.00, 'F16-FY2526-0001', 260000.00, 52000.00, 0, 200000.00, '2025-12', 'PAY-202512-0001', 'DOC-PAY-202512-0001', 200.00, 78000.00, 'PROCESSED', 44200.00, 60000.00, '100112233445'),
    (gen_random_uuid(), 115000.00, 'PAY-BATCH-202611', CURRENT_TIMESTAMP, 'EMP1001', 'Arjun Mehta', 'ENT-01', 'BLRN12345E', 13800.00, 'F16-FY2627-1001', 230000.00, 46000.00, 0, 182900.00, '2026-11', 'PAY-202611-1001', 'DOC-PAY-202611-1001', 200.00, 69000.00, 'PROCESSED', 33100.00, 47100.00, '100987654321'),
    (gen_random_uuid(), 120000.00, 'PAY-BATCH-202611', CURRENT_TIMESTAMP, 'EMP-0102', 'Meenakshi Iyer', 'ENT-01', 'BLRN12345E', 14400.00, 'F16-FY2627-0102', 240000.00, 48000.00, 0, 189000.00, '2026-11', 'PAY-202611-0102', 'DOC-PAY-202611-0102', 200.00, 72000.00, 'PROCESSED', 36400.00, 51000.00, '100223344556'),
    (gen_random_uuid(), 125000.00, 'PAY-BATCH-202611', CURRENT_TIMESTAMP, 'EMP-0205', 'Arjun Deshmukh', 'ENT-01', 'BLRN12345E', 15000.00, 'F16-FY2627-0205', 250000.00, 50000.00, 0, 195000.00, '2026-11', 'PAY-202611-0205', 'DOC-PAY-202611-0205', 200.00, 75000.00, 'PROCESSED', 39800.00, 55000.00, '100334455667'),
    (gen_random_uuid(), 85000.00, 'PAY-BATCH-202611', CURRENT_TIMESTAMP, 'EMP-1024', 'Ananya Deshmukh', 'ENT-02', 'MUMN54321K', 10200.00, 'F16-FY2627-1024', 170000.00, 34000.00, 0, 139000.00, '2026-11', 'PAY-202611-1024', 'DOC-PAY-202611-1024', 200.00, 51000.00, 'PROCESSED', 20600.00, 31000.00, '100443322110')
) AS seed (id, basic_salary, batch_id, created_at, employee_id, employee_name, employer_entity_id, employer_tan, epf_employee_12_pct, form16_doc_id, gross_earnings, hra, lop_days, net_pay, pay_month, payroll_id, payslip_doc_id, professional_tax, special_allowance, status, tds, total_deductions, uan_number)
WHERE NOT EXISTS (SELECT 1 FROM payroll_records p WHERE p.employee_id = seed.employee_id AND p.pay_month = seed.pay_month)
ON CONFLICT DO NOTHING;
