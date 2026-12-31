# Epic `HRMS-E11`: Real-Time Notifications, Outbox & Multi-Channel Email Engine

**Last Updated:** 2026-12-29  
**Target Quarter:** Q1 2027 (Feb – Mar 2027)  
**Priority:** P0 (Critical)  
**Estimated Effort:** 34 Story Points  
**Affected Services:** `notification-pdf-service`, `hrms-platform-starter`, `api-gateway`, `frontend`

---

## 1. Business Goal

Evolve notifications from database-polled IN_APP records into an event-driven, real-time, multi-channel notification platform (In-App SSE push + SMTP/AWS SES Email + optional Slack/Teams webhook) with guaranteed delivery via Transactional Outbox and full DPDP-safe redaction.

---

## 2. User Stories

### `HRMS-1101` — Transactional Outbox Publisher for `hrms.notifications.events` (8 pts)
- **Labels:** `backend`, `kafka`, `outbox`, `dapr`
- **Acceptance Criteria:**
  - Domain services (`recruitment`, `risk-audit`, `bgv`, `onboarding-docs`, `payroll`, `time-attendance`, `employee-master` offboarding) write notification events inside the same DB transaction as the business state change.
  - Relay worker publishes to Kafka topic `hrms.notifications.events` via Dapr Pub/Sub with idempotency key (`event_id`).
  - Duplicate event replays are ignored via `processed_events`.

### `HRMS-1102` — Real-Time SSE Push Stream for Header Bell Popover (8 pts)
- **Labels:** `backend`, `frontend`, `sse`, `realtime`
- **Acceptance Criteria:**
  - Expose `GET /api/v1/notifications/stream` (Server-Sent Events) scoped strictly to the authenticated JWT subject/email.
  - Frontend `NotificationStore` subscribes with auto-reconnect + exponential backoff and updates unread badge live without manual page refresh.
  - Graceful fallback to polling `GET /api/v1/notifications` if SSE drops.

### `HRMS-1103` — SMTP / AWS SES Email Adapter with DPDP-Safe Templates (8 pts)
- **Labels:** `backend`, `email`, `dpdp`, `security`
- **Acceptance Criteria:**
  - Pluggable email provider (`SMTP` for local Mailpit/MailHog, `AWS SES` / `Azure Communication Services` for cloud).
  - HTML + plaintext templates for Offer Released, BGV Initiated/Completed, Risk Approval Pending, Payslip Ready, Timesheet Reminder, and FnF Settlement.
  - Enforce zero sensitive PII (no raw PAN, bank account, salary breakup, or passwords) in email body — link back to authenticated portal.

### `HRMS-1104` — Notification Preferences & Delivery Retry/DLQ Console (10 pts)
- **Labels:** `frontend`, `backend`, `ops`
- **Acceptance Criteria:**
  - Users can toggle per-category Email vs In-App preferences (`My Self-Service → Notifications`).
  - Failed deliveries retry with exponential backoff (max 5 attempts) before landing in `hrms.notifications.dlq`.
  - Admin Ops screen shows delivery status counts (`SENT`, `FAILED`, `DLQ`) with manual retry action for `ROLE_SUPER_ADMIN`.

---

## 3. Technical Notes
- **Flyway Migration (`notification-pdf-service`):** Add `notification_preferences`, `notification_templates`, and `delivery_attempts` tables.
- **Security:** Verify tenant/recipient authorization on `/stream`, `/{id}/read`, and `/mark-all-read` (prevent IDOR across users).

## 4. Refinement Notes for Jira

- **Event contract:** Before coding `HRMS-1101`, publish a versioned envelope with `event_id`, event type/version, occurrence time, tenant/recipient reference, correlation/trace IDs, and a minimal payload. Define the owning service and topic contract; no consumer should query another service's database. Outbox relay is at-least-once, so consumers deduplicate by `event_id`; do not claim exactly-once delivery.
- **SSE contract:** Specify event name/id, initial unread count behavior, heartbeat, reconnect cursor (`Last-Event-ID`) or deliberate replay limitation, and maximum connection/resource policy. Ensure proxy buffering/timeouts support SSE. If the client is logged out or its token expires, close the stream and require re-authentication. Polling fallback must back off and stop on logout.
- **Delivery state:** Separate business notification state from per-channel delivery attempts. Define idempotency key, retryable vs permanent errors, exponential-backoff bounds, DLQ payload redaction, retention, and who may retry. A manual retry must be audited and must not duplicate an already accepted provider send without an explicit idempotency guarantee.
- **Preferences and templates:** Define category defaults, opt-out rules for mandatory/security notices, locale/timezone, template versioning, unsubscribe behavior where legally required, and provider secrets/health checks. Never put payroll details or direct identifiers in email; use an authenticated deep link.
- **Verification:** Add integration tests for transaction rollback (no event), relay restart, duplicate delivery, expired recipient access, cross-user read/stream attempts, provider timeout, DLQ replay, and HTML/plaintext template redaction. Add delivery-lag and failure metrics with alert thresholds.
