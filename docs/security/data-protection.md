# HR data protection

**Last Updated:** 2026-12-29

| Data | Handling rule |
| --- | --- |
| Employee, candidate and dependent records | Collect only fields needed for the workflow. Restrict access by purpose and record ownership. |
| Aadhaar, PAN, bank details and payroll | Mask identifiers, limit exports and audit access. Keep raw values out of URLs, logs and test fixtures. |
| Background checks and identity documents | Use private storage, authenticated downloads and time-limited access. Review retention with the data owner. |
| Operational telemetry | Prefer event type, service, outcome and correlation ID. Exclude request bodies, tokens and document contents. |

Use synthetic fixtures locally. Do not copy production databases into development. Apply encryption in transit and at rest in shared environments. Review backup access, deletion schedules and legal holds with the data owner.

Before enabling a log field, inspect a synthetic success and failure through the service, collector and Splunk. Redact at the source because downstream filters may miss multiline exceptions. Restrict dashboards and exports. Escalate accidental disclosure through [incident response](incident-response.md).

Ask the privacy team to assess applicable requirements, including India's DPDP framework, when introducing a new collection purpose, processor, retention period or transfer. Record the decision privately.
