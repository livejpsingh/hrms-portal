INSERT INTO notification_record (id, channel, read_at, read_flag, recipient, sent_at, status, subject, template_code)
SELECT seed.*
FROM (VALUES
    (gen_random_uuid(), 'IN_APP', NULL::timestamptz, false, 'admin@hrms.local', CURRENT_TIMESTAMP - INTERVAL '15 minutes', 'SENT', '2 pre-onboarding risk cases (APP-2026-001, APP-2026-002) require 4-eyes checker review.', 'RISK_QUEUE_PENDING'),
    (gen_random_uuid(), 'IN_APP', NULL::timestamptz, false, 'admin@hrms.local', CURRENT_TIMESTAMP - INTERVAL '45 minutes', 'SENT', 'FnF settlement cases OFF-401 and OFF-402 are awaiting checker sign-off.', 'FNF_APPROVAL_PENDING'),
    (gen_random_uuid(), 'IN_APP', NULL::timestamptz, false, 'employee@hrms.local', CURRENT_TIMESTAMP - INTERVAL '20 minutes', 'SENT', 'Your November 2026 payslip (PAY-202611-3088) is ready for download.', 'PAYSLIP_PUBLISHED'),
    (gen_random_uuid(), 'IN_APP', NULL::timestamptz, false, 'employee@hrms.local', CURRENT_TIMESTAMP - INTERVAL '60 minutes', 'SENT', 'Your onboarding documents (DOC-OFF-88, DOC-APT-88, DOC-NDA-88) are available in WORM vault.', 'ONBOARDING_DOCS_READY')
) AS seed (id, channel, read_at, read_flag, recipient, sent_at, status, subject, template_code)
WHERE NOT EXISTS (SELECT 1 FROM notification_record n WHERE n.recipient = seed.recipient)
ON CONFLICT DO NOTHING;
