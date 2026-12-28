INSERT INTO legal_document (id, application_id, created_at, doc_id, doc_type, employee_id, esign_status, minio_object_key, sha256_checksum, template_version, updated_at, worm_locked)
VALUES
    (gen_random_uuid(), 'APP-2026-001', CURRENT_TIMESTAMP, 'DOC-OFF-88', 'OFFER_LETTER', 'EMP-3088', 'SIGNED', 'worm/APP-2026-001/DOC-OFF-88.pdf', '23ed5de9ca9381a716dc1ec95c6a725b8ae232e587634417436d39f239a0dd13', 'v1.0', CURRENT_TIMESTAMP, true),
    (gen_random_uuid(), 'APP-2026-001', CURRENT_TIMESTAMP, 'DOC-APT-88', 'APPOINTMENT_LETTER', 'EMP-3088', 'INITIATED', 'worm/APP-2026-001/DOC-APT-88.pdf', '75276676232cde5bd9b05891e18befd9cb2b0a76eb4ad66b2cfca51ec8d76df6', 'v1.0', CURRENT_TIMESTAMP, true),
    (gen_random_uuid(), 'APP-2026-001', CURRENT_TIMESTAMP, 'DOC-NDA-88', 'NDA', 'EMP-3088', 'INITIATED', 'worm/APP-2026-001/DOC-NDA-88.pdf', '93d5f1efae049334f021173d1c5dd6bee536adf81815de5965fc147cf2d15a34', 'v1.0', CURRENT_TIMESTAMP, true)
ON CONFLICT DO NOTHING;
