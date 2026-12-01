# 04 — Frontend Security & Compliance Specification (High Priority)

> **Backend References**: [00-requirement-understanding-and-gaps.md](../00-requirement-understanding-and-gaps.md) (`NFR-06`, `NFR-07`, `NFR-08`), [01-architecture-and-hld.md](../01-architecture-and-hld.md).

Because the HRMS Portal handles **sensitive personal & financial data** (PAN, Aadhaar, UAN, Bank Accounts, Salary, BGV Criminal/Employment Reports, Form 16), secure frontend-to-backend communication is **mandatory (P0)** under **India's DPDP Act, IT Act 2000, GDPR, and OWASP ASVS Level 2**.

---

## 1. Authentication & Token Security (Keycloak OIDC PKCE + SAML 2.0)

1. **Authorization Code Flow + PKCE Only**:
   - Implicit flow (`response_type=token`) is strictly **disabled** in Keycloak.
   - Angular generates a cryptographically random `code_verifier` and `code_challenge (S256)` for every login redirect.
2. **No Tokens in `localStorage` or `sessionStorage`**:
   - Access Tokens (short-lived: `5 mins`) are stored **strictly in memory** (inside `KeycloakAuthService` private signal/closure) to prevent XSS token exfiltration.
   - Refresh Tokens use **HttpOnly, Secure, SameSite=Strict** cookies via a lightweight BFF / Keycloak silent-refresh iframe (`check-sso`), preventing JavaScript access.
3. **SAML 2.0 Federation Security**:
   - Corporate SAML assertions are validated exclusively by **Keycloak** (signed XML assertions + `NotBefore`/`NotOnOrAfter` clock-skew check). Angular never parses raw SAML XML.
4. **Idle Session Timeout (`SessionTimeoutService`)**:
   - Automatic warning at `13 mins` of inactivity and forced Keycloak SSO logout + in-memory state wipe at `15 mins`.

---

## 2. Transport, Gateway & Browser Hardening

| Control | Implementation |
| :--- | :--- |
| **TLS 1.3 / HTTPS Only** | HSTS (`Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`) enforced at WAF / Load Balancer. |
| **Strict CORS Allowlist** | Spring Cloud API Gateway allows **only** `https://portal.hrms-enterprise.com` (no `*` wildcards); `allowCredentials: true`. |
| **Content Security Policy (CSP)** | `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' (Tailwind build); connect-src 'self' https://api.hrms-enterprise.com https://sso.hrms-enterprise.com; frame-ancestors 'none';` |
| **Clickjacking & MIME Sniffing** | `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`. |
| **XSS Prevention** | Angular's built-in DOM sanitization; **zero** `bypassSecurityTrustHtml` usage on candidate/BGV/audit text fields. |
| **CSRF Protection** | Bearer JWT in `Authorization` header (for API calls) + `SameSite=Strict` + `X-XSRF-TOKEN` on cookie-backed endpoints. |
| **Rate Limiting & Replay** | Redis-backed rate limiting at API Gateway + `X-Idempotency-Key` (UUID) on all state-changing `POST`/`PUT` requests. |

---

## 3. DPDP Act / GDPR PII Protection on Frontend

1. **Default Masked Rendering (`PiiMaskedFieldComponent`)**:
   - APIs return masked PII by default (`panMasked: "ABCDE****K"`, `bankAccountMasked: "XXXXXX4321"`).
   - Unmasking requires an explicit user click -> `POST /api/v1/employees/{id}/pii-unmask` with a mandatory `reason` -> logged to `audit-log-service` (`FR-15`) and auto-re-masked in UI after **30 seconds**.
2. **Zero Sensitive PII in Browser Storage / URLs**:
   - Never pass `PAN`, `Aadhaar`, `UAN`, `salary`, or `email` in URL query parameters (`?pan=...` is forbidden so it never leaks into browser history or proxy logs).
   - Never persist employee/payroll payloads in `localStorage`, `sessionStorage`, or IndexedDB.
3. **Secure WORM Document Downloads (Offer, BGV, Form 16)**:
   - Angular **never** receives direct MinIO/S3 credentials or public bucket URLs.
   - Downloads stream through `GET /api/v1/documents/{docId}/download` (RBAC-checked at Gateway + Service), verified against `X-Content-Sha256`, and rendered in a sandboxed blob viewer.

---

## 4. Pre-Release Frontend Security Checklist

- [ ] `npm audit --production` & Snyk/OWASP dependency check pass with zero High/Critical CVEs.
- [ ] Source maps (`sourceMap: false`) disabled in production `angular.json` build.
- [ ] CSP, HSTS, and `X-Frame-Options: DENY` headers verified in staging.
- [ ] In-memory JWT verified (zero tokens in `localStorage`/`sessionStorage`).
- [ ] RBAC negative tests: `ROLE_EMPLOYEE` attempting `/admin/cache` or `/api/v1/risk-audit/*/decision` receives `403 Forbidden`.
