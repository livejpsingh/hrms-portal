# 03 — Frontend-to-Backend API Contracts (Request & Response)

**Last Updated:** 2026-12-29

> **Gateway Base URL**: `https://api.hrms-enterprise.com/api/v1` (Spring Boot 4.0.2 API Gateway -> Dapr Sidecar).
> **Backend References**: [01-architecture-and-hld.md](../01-architecture-and-hld.md), [hrms-sample-data.xlsx](../../data/hrms-sample-data.xlsx).

---

## 1. Standard Request Headers & Error Envelope

### Mandatory Request Headers (Attached by `JwtAuthInterceptor`)
- `Authorization: Bearer <keycloak_access_token>`
- `Content-Type: application/json`
- `traceparent: 00-<traceId>-<spanId>-01` (OpenTelemetry W3C TraceContext)
- `X-Idempotency-Key: <uuid>` (Required on all `POST`/`PUT` financial, approval, and onboarding mutations)

### Standard Error Response Envelope (`4xx` / `5xx`)
```json
{
  "timestamp": "2026-11-30T17:35:00Z",
  "status": 403,
  "error": "FORBIDDEN",
  "code": "RBAC_INSUFFICIENT_ROLE",
  "message": "ROLE_RISK_AUDITOR required for Maker-Checker sign-off",
  "traceId": "4bf92f3577b34da6a3ce929d0e0e4736",
  "path": "/api/v1/risk-audit/APP-2026-002/approve"
}
```

---

## 2. IAM & Profile (`user-iam-service`) — `[FR-02]`

### `GET /api/v1/iam/me` (Called immediately after Keycloak SSO login)
- **Response (`200 OK`)**:
```json
{
  "userId": "USR-1004",
  "employeeId": "EMP-10042",
  "fullName": "Ananya Deshmukh",
  "email": "ananya.d@nexatech.in",
  "department": "Product Engineering",
  "phone": "+91 98450 10042",
  "avatarUrl": "https://api.hrms-enterprise.com/api/v1/users/EMP-10042/avatar",
  "preferredTaxRegime": "NEW",
  "emailNotificationsEnabled": true,
  "ssoProtocol": "SAML_2.0",
  "employerEntityId": "ENT-01",
  "employerEntityName": "NexaTech Cloud Systems Pvt. Ltd.",
  "roles": ["ROLE_EMPLOYEE"],
  "canSwitchViewRole": false,
  "defaultDashboard": "SCR-02",
  "permissions": ["SELF_PROFILE_READ", "PAYSLIP_READ", "TIMESHEET_SUBMIT"]
}
```
> **Supported IT & Product Company Roles (`roles[]`)**: `ROLE_EMPLOYEE`, `ROLE_MANAGER`, `ROLE_PRODUCT_MANAGER`, `ROLE_HR_OPS`, `ROLE_HR_RECRUITER`, `ROLE_HR_HEAD`, `ROLE_FINANCE`, `ROLE_RISK_AUDITOR`, `ROLE_VP_HEAD`, `ROLE_SUPER_ADMIN` (`ROLE_FINANCE` supersedes legacy `ROLE_PAYROLL_ADMIN`). `department` resolves `DEF-007`; `canSwitchViewRole` is `true` **only** when `roles` contains `ROLE_SUPER_ADMIN`, `ROLE_HR_HEAD`, or `ROLE_VP_HEAD`.

### `PATCH /api/v1/users/me/profile` (Manage Account)
- **Request**:
```json
{
  "fullName": "Ananya Deshmukh",
  "phone": "+91 98450 10042",
  "preferredTaxRegime": "NEW",
  "emailNotificationsEnabled": true
}
```
- **Response (`200 OK`)**: Updated user profile DTO + emits `user.profile.updated` to Kafka topic `hrms.notifications.events`.

### `POST /api/v1/users/me/avatar` (Change Photo — Individual Logged-In User)
- **Request**: `multipart/form-data` (`file`: binary image; validated for MIME `image/png`, `image/jpeg`, `image/webp` and size `<= 2 MB` / `2097152` bytes).
- **Response (`200 OK`)**: `{ "employeeId": "EMP-10042", "avatarUrl": "/api/v1/users/EMP-10042/avatar?v=1733719000" }` + emits `user.avatar.updated` to Kafka topic `hrms.notifications.events`.

---

## 3. Recruitment & JD (`recruitment-service`) — `[FR-03]`

### `POST /api/v1/recruitment/requisitions` (`ROLE_HR_RECRUITER`)
- **Request**:
```json
{
  "jobTitle": "Senior Java Microservices Architect",
  "grade": "C3A",
  "mandatorySkills": ["JDK 25", "Spring Boot", "Kafka", "Dapr", "Kubernetes"],
  "minExpYears": 8,
  "maxExpYears": 12,
  "minEducation": "B.Tech / M.Tech CS",
  "clientAccount": "BFSI-CITI-01",
  "hiringManagerId": "EMP1002"
}
```
- **Response (`201 Created`)**: `{ "requisitionId": "REQ-JD-001", "status": "OPEN" }`

---

## 4. Pre-Onboarding Risk, Audit & Maker-Checker (`risk-audit-service`) — `[FR-04, FR-05]`

### `GET /api/v1/risk-audit/queue?status=PENDING_CHECKER&page=0&size=20`
- **Response (`200 OK`)**:
```json
{
  "content": [
    {
      "applicationId": "APP-2026-002",
      "candidateName": "Meera Krishnan",
      "requisitionId": "REQ-JD-002",
      "jdMatchScore": 74,
      "duplicatePanFlag": false,
      "coolingOffFlag": false,
      "riskLevel": "MEDIUM",
      "bgvOverallStatus": "AMBER",
      "makerUser": "USR-1003",
      "auditStatus": "PENDING_CHECKER"
    }
  ],
  "totalElements": 1
}
```

### `POST /api/v1/risk-audit/{applicationId}/decision` (`ROLE_RISK_AUDITOR` — Checker)
- **Request**:
```json
{
  "decision": "APPROVED_WITH_EXCEPTION",
  "justification": "74% JD match acceptable; 6 yrs Angular experience verified via BGV.",
  "actionType": "CHECKER"
}
```
- **Response (`200 OK`)**: `{ "applicationId": "APP-2026-002", "auditStatus": "APPROVED_WITH_EXCEPTION", "eventPublished": "onboarding.risk.cleared" }`

---

## 5. BGV & Onboarding Legal Documents (`bgv-service`, `onboarding-docs-service`) — `[FR-06, FR-07, NFR-08]`

### `GET /api/v1/bgv/cases/{applicationId}`
- **Response (`200 OK`)**:
```json
{
  "bgvCaseId": "BGV-9001",
  "vendorCode": "AUTHBRIDGE",
  "overallStatus": "GREEN",
  "checks": [
    { "checkType": "EDUCATION", "status": "GREEN", "docId": "DOC-BGV-1", "sha256": "e3b0c442..." },
    { "checkType": "UAN_HISTORY", "status": "GREEN", "docId": "DOC-BGV-3", "sha256": "2c26b46b..." }
  ]
}
```

### `POST /api/v1/onboarding/documents/generate` (`ROLE_HR_OPS`, `ROLE_HR_HEAD`, `ROLE_SUPER_ADMIN`)
- **Request**:
```json
{
  "applicationId": "APP-2026-001",
  "entityId": "ENT-01",
  "docTypes": ["OFFER_LETTER", "JOINING_LETTER", "APPOINTMENT_LETTER", "NDA", "IP_ASSIGNMENT"],
  "triggerEsign": true
}
```
- **Response (`202 Accepted`)**: `{ "batchId": "ONB-BATCH-88", "status": "GENERATING_PDF_AND_ESIGN", "pdfUrls": { "OFFER_LETTER": "/api/v1/onboarding/documents/DOC-OFF-88/pdf?type=OFFER", "APPOINTMENT_LETTER": "/api/v1/onboarding/documents/DOC-APT-88/pdf?type=APPOINTMENT" } }`

### `GET /api/v1/onboarding/documents/{docId}/pdf?type=OFFER|APPOINTMENT` (Offer & Appointment Letter PDF Download)
- **Roles**: `ROLE_HR_OPS`, `ROLE_HR_HEAD`, `ROLE_VP_HEAD`, `ROLE_SUPER_ADMIN`, or `ROLE_EMPLOYEE` (own documents only).
- **Response (`200 OK`)**: `application/pdf` binary stream (`Content-Disposition: attachment; filename="Offer_Letter_<candidateId>.pdf"` or `"Appointment_Letter_<candidateId>.pdf"`), `X-Content-Sha256` WORM checksum header; triggers `onboarding.document.generated` on `hrms.notifications.events`.

### `GET /api/v1/documents/{docId}/download` (Secure WORM Stream — BGV Reports & Signed Vault Docs)
- **Response (`200 OK`)**: `application/pdf` binary stream with `X-Content-Sha256` header (never exposes raw MinIO/S3 credentials to browser).

---

## 6. Employee Master & Project Allocation (`employee-master-service`) — `[FR-08]`

### `GET /api/v1/employees/{employeeId}` (`ROLE_EMPLOYEE` for self, `ROLE_HR_OPS` for all)
- **Response (`200 OK`)** (PII masked by default per `NFR-07`):
```json
{
  "employeeId": "EMP1001",
  "employerEntityId": "TCSL-IN",
  "fullName": "Arjun Mehta",
  "employmentType": "FTE",
  "designation": "Principal Architect",
  "grade": "C3A",
  "panMasked": "ABCDE****K",
  "uanNumber": "100987654321",
  "allocation": {
    "allocationType": "BILLABLE",
    "clientCode": "CITI-US",
    "projectCode": "PRJ-CITI-PAY-01",
    "clientBgvCleared": true
  }
}
```

### `POST /api/v1/employees/{employeeId}/pii-unmask` (Audit-Logged Reveal — `[NFR-07]`)
- **Request**: `{ "field": "PAN", "reason": "Statutory Form 16 Verification" }`
- **Response (`200 OK`)**: `{ "field": "PAN", "value": "ABCDE1234K", "auditEventId": "evt-9910b2" }`

---

## 7. Payroll, EPFO, Form 16, Timesheets & FnF (`payroll-statutory-service`, `time-attendance-service`) — `[FR-09..FR-12]`

### `POST /api/v1/payroll/batches/run` (`ROLE_FINANCE`, `ROLE_HR_HEAD`, `ROLE_SUPER_ADMIN`)
- **Request**: `{ "employerEntityId": "ENT-01", "payMonth": "2026-11", "includeForm16": false }`
- **Response (`202 Accepted`)**: `{ "batchId": "PAY-BATCH-202611", "totalEmployees": 500000, "status": "QUEUED_IN_KAFKA" }`

### `GET /api/v1/payroll/my-payslips?year=2026` (`ROLE_EMPLOYEE`)
- **Response (`200 OK`)**:
```json
[
  {
    "payrollId": "PAY-202611-1001",
    "payMonth": "2026-11",
    "employerTan": "MUMT12345E",
    "grossEarnings": 230000.00,
    "totalDeductions": 47100.00,
    "netPay": 182900.00,
    "payslipDocId": "DOC-PAY-1001",
    "form16DocId": "F16-FY2627-1001"
  }
]
```

### `POST /api/v1/timesheets/submit` (`ROLE_EMPLOYEE`)
- **Request**: `{ "weekStart": "2026-11-23", "projectCode": "PRJ-CITI-PAY-01", "billableHours": 40.0, "nonBillableHours": 2.0, "nightShiftDays": 2 }`
- **Response (`201 Created`)**: `{ "timesheetId": "TS-2026W47-1001", "approvalStatus": "PENDING_MANAGER" }`

### `POST /api/v1/offboarding/{offboardingId}/fnf-approve` (`ROLE_FINANCE` / `ROLE_HR_HEAD` Checker)
- **Request**: `{ "decision": "APPROVED_FOR_PAYOUT", "comments": "IT, Admin & PM clearances verified." }`
- **Response (`200 OK`)**: `{ "offboardingId": "OFF-2026-041", "fnfNetPayable": 243500.00, "fnfStatus": "APPROVED_FOR_PAYOUT" }`

---

## 8. Cache Governance & Audit Logs (`cache-management-service`, `audit-log-service`) — `[FR-14, FR-15]`

- `GET /api/v1/admin/cache/policies` (`ROLE_SUPER_ADMIN`) -> Lists Redis + L1 Caffeine policies.
- `POST /api/v1/admin/cache/evict` (`ROLE_SUPER_ADMIN`) -> `{ "namespace": "emp-profile", "key": "EMP-10042" }` -> Triggers Redis Pub/Sub eviction across all pods.
- `GET /api/v1/admin/audit-logs?entityId=APP-2026-002` (`ROLE_RISK_AUDITOR`, `ROLE_HR_HEAD`, `ROLE_VP_HEAD`, `ROLE_FINANCE`, `ROLE_SUPER_ADMIN`) -> Returns immutable append-only audit trail.

---

## 9. Header Notifications & Real Email Trigger Contracts (`notification-pdf-service`) — `[FR-13, HRMS-905]`

### `GET /api/v1/notifications?unreadOnly=false&limit=25`
- **Response (`200 OK`)**:
```json
{
  "unreadCount": 2,
  "items": [
    {
      "id": "NTF-20261209-101",
      "timestamp": "2026-12-09T10:15:32Z",
      "title": "Offer Letter PDF Generated",
      "message": "Generated & downloaded Offer Letter PDF for Aarav Sharma (CAN-9012).",
      "screenId": "SCR-08",
      "actor": "Divya Ramachandran (EMP-10031)",
      "read": false,
      "emailDispatch": {
        "status": "DISPATCHED",
        "recipient": "divya.r@nexatech.in",
        "subject": "[HRMS Portal] Offer Letter PDF Generated",
        "messageId": "ses-01020193b4c8-991a",
        "dispatchedAt": "2026-12-09T10:15:33Z"
      }
    }
  ]
}
```

### `PATCH /api/v1/notifications/{id}/read` & `POST /api/v1/notifications/read-all`
- **Response (`200 OK`)**: `{ "updated": true, "unreadCount": 0 }`

### `GET /api/v1/notifications/stream` (Real-Time SSE / WebSocket Push)
- **Protocol**: `text/event-stream` (or WebSocket upgrade via API Gateway with Bearer JWT).
- **Event Payload (`event: notification`)**: Same notification record DTO emitted immediately after `notification-pdf-service` persists `hrms_notif_db.notification_log` and dispatches the real email.

### Backend Kafka Event Contract (`hrms.notifications.events`)
- **Producer**: Any domain microservice via Transactional Outbox (`outbox_events` -> Dapr Pub/Sub `pubsub.kafka`).
- **Consumer**: `notification-pdf-service` (idempotent via `processed_events`, DLQ `hrms.notifications.events.dlq`).
- **Envelope**:
```json
{
  "eventId": "550e8400-e29b-41d4-a716-446655440000",
  "eventType": "onboarding.document.generated",
  "occurredAt": "2026-12-09T10:15:30Z",
  "traceId": "00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01",
  "actor": { "employeeId": "EMP-10031", "email": "divya.r@nexatech.in", "role": "ROLE_HR_OPS" },
  "recipient": { "employeeId": "EMP-10031", "email": "divya.r@nexatech.in" },
  "screenId": "SCR-08",
  "title": "Offer Letter PDF Generated",
  "summary": "Generated & downloaded Offer Letter PDF for Aarav Sharma (CAN-9012).",
  "templateCode": "HRMS_DOC_GENERATED_V1",
  "templateData": { "docType": "OFFER_LETTER", "candidateId": "CAN-9012" }
}
```

---

## Implemented Backend Alignment Contracts (HRMS-908)

### `PUT /api/v1/iam/me` & `POST /api/v1/iam/me/avatar` (`user-iam-service`)
- **Request (`PUT /api/v1/iam/me`)**: `{ "fullName"?: string, "department"?: string, "designation"?: string, "avatarUrl"?: string }`
- **Response (`200 OK`)**: Updated `IamMeResponse` including `department`, `designation`, and `avatarUrl`.

### `GET /api/v1/recruitment/applications` (`recruitment-service`)
- **Query**: `?requisitionId=` (optional)
- **Response (`200 OK`)**: Array of `CandidateApplication` records (`applicationId`, `requisitionId`, `candidateName`, `candidateEmail`, `expYears`, `skillsCsv`, `education`, `status`).

### `GET /api/v1/offboarding/cases`, `POST /api/v1/offboarding/resignations`, `POST /api/v1/offboarding/cases/{caseId}/fnf-decision` (`employee-master-service`)
- **Resignation Request**: `{ "employeeId": string, "employeeName": string, "lastWorkingDay": string, "reason"?: string }` -> `201 Created` (`OffboardingCase`).
- **FnF Decision Request**: `{ "decision": "APPROVED" | "HOLD", "remarks"?: string }` -> `200 OK` (`OffboardingCase`).

### `PATCH /api/v1/notifications/{id}/read` & `POST /api/v1/notifications/mark-all-read` (`notification-pdf-service`)
- **Mark Single Read (`PATCH`)**: Returns updated `NotificationRecord` with `readFlag: true` and `readAt`.
- **Mark All Read (`POST`)**: Optional `?recipient=`, returns `{ "updated": number }`.
