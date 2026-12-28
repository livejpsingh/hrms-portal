-- Normalize the legacy demo case only when it has no linked reports.
UPDATE bgv_case SET bgv_case_id = 'BGV-9001', overall_status = 'GREEN',
    completed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
WHERE application_id = 'APP-2026-001' AND bgv_case_id = 'BGV-2026-001'
  AND NOT EXISTS (SELECT 1 FROM bgv_report_item WHERE bgv_case_id = 'BGV-2026-001')
  AND NOT EXISTS (SELECT 1 FROM bgv_case WHERE bgv_case_id = 'BGV-9001');

INSERT INTO bgv_case (id, application_id, bgv_case_id, completed_at, created_at, overall_status, updated_at, vendor_code)
VALUES
    (gen_random_uuid(), 'APP-2026-001', 'BGV-9001', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'GREEN', CURRENT_TIMESTAMP, 'AUTHBRIDGE'),
    (gen_random_uuid(), 'APP-2026-002', 'BGV-9002', NULL, CURRENT_TIMESTAMP, 'AMBER', CURRENT_TIMESTAMP, 'AUTHBRIDGE'),
    (gen_random_uuid(), 'APP-2026-005', 'BGV-9005', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'RED', CURRENT_TIMESTAMP, 'AUTHBRIDGE')
ON CONFLICT DO NOTHING;

INSERT INTO bgv_report_item (id, bgv_case_id, check_type, doc_id, sha256, status, updated_at)
SELECT seed.*
FROM (VALUES
    (gen_random_uuid(), 'BGV-9001', 'EDUCATION', 'DOC-BGV-9001-EDU', 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855', 'GREEN', CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'BGV-9001', 'EMPLOYMENT', 'DOC-BGV-9001-EMP', 'a4b1c2d3e4f5061728394a5b6c7d8e9f0123456789abcdef0123456789abcdef', 'GREEN', CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'BGV-9001', 'CRIMINAL', 'DOC-BGV-9001-CRM', '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08', 'GREEN', CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'BGV-9001', 'ADDRESS', 'DOC-BGV-9001-ADR', '4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a', 'GREEN', CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'BGV-9001', 'UAN_HISTORY', 'DOC-BGV-9001-UAN', '2c26b46b68ffc68ff99b453c1d30413413422d706483bfa0f98a5e886266e7ae', 'GREEN', CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'BGV-9002', 'EDUCATION', 'DOC-BGV-9002-EDU', '6b86b273ff34fce19d6b804eff5a3f5747ada4eaa22f1d49c01e52ddb7875b4b', 'GREEN', CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'BGV-9002', 'EMPLOYMENT', 'DOC-BGV-9002-EMP', 'd4735e3a265e16eee03f59718b9b5d03019c07d8b6c51f90da3a666eec13ab35', 'AMBER', CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'BGV-9005', 'EDUCATION', 'DOC-BGV-9005-EDU', 'e7f6c011776e8db7cd330b54174fd76f7d0216b612387a5ffcfb81e6f0919683', 'GREEN', CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'BGV-9005', 'EMPLOYMENT', 'DOC-BGV-9005-EMP', '7902699be42c8a8e46fbbb4501726517e86b22c56a189f7625a6da49081b2451', 'RED', CURRENT_TIMESTAMP)
) AS seed (id, bgv_case_id, check_type, doc_id, sha256, status, updated_at)
WHERE EXISTS (SELECT 1 FROM bgv_case c WHERE c.bgv_case_id = seed.bgv_case_id)
  AND NOT EXISTS (SELECT 1 FROM bgv_report_item i WHERE i.bgv_case_id = seed.bgv_case_id)
ON CONFLICT DO NOTHING;
