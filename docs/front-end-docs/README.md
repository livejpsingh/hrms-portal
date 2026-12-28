# Frontend Documentation — Angular 19+ & Tailwind CSS HRMS Portal

**Last Updated:** 2026-12-29

This folder contains the complete **Frontend Architecture, Requirement Understanding, Screen/Feature Specifications, Tailwind CSS Design System, API Contracts, and Security/Compliance Standards** for the Enterprise HRMS Portal.

## Frontend Documentation Index

1. **[01 — Frontend Requirement Understanding & UX Specification](01-frontend-requirement-and-ux-spec.md)**
   - Clean single-screen Login (`HRMS Portal — Complete HR Solution`) -> Keycloak SSO (OIDC + SAML 2.0) across 10 IT/product company roles
   - Top-right profile dropdown (Details, Manage Account, Change Photo, Sign Out), restricted Role Switcher (`ROLE_SUPER_ADMIN`, `ROLE_HR_HEAD`, `ROLE_VP_HEAD`), icon-only sidebar with hover tooltips, central `<h1 id="screen-heading">`, and Header Notification Bar
   - End-to-end Feature & Screen mapping (`SCR-01`–`SCR-15`) to Backend `FR-01`–`FR-15`
2. **[02 — Angular Architecture, Folder Structure & Tailwind CSS Design System](02-angular-architecture-and-tailwind-structure.md)**
   - Modular folder layout (`features/`, `screens/`, `styles/`, `core/`, `shared/`)
   - Uniform Tailwind CSS configuration, design tokens, and component patterns (`app-shell` icon-only sidebar, floating tooltips, profile dropdown, notification popover)
   - Signals state management (`UserProfileStore`, `NotificationStore`), RBAC Route Guards, and `*appHasRole` directives
3. **[03 — Frontend-to-Backend API Contracts (Request & Response)](03-frontend-api-contracts.md)**
   - Complete REST + SSE/WebSocket API contracts routed via Spring Boot 4.0.2 API Gateway -> Dapr
   - Exact Headers, Request Payloads, Response DTOs (including Offer/Appointment PDF download, Notification feed, Profile/Avatar updates, `hrms.notifications.events` Kafka trigger contract), and Error envelopes
4. **[04 — Frontend Security & Compliance Specification (High Priority)](04-frontend-security-and-compliance.md)**
   - OAuth 2.0 PKCE + SAML 2.0 token handling, CSP, XSS/CSRF/CORS, avatar upload validation (`PNG/JPEG/WEBP <= 2 MB`), privileged role switcher enforcement
   - DPDP Act / GDPR PII masking, PII-redacted email templates, audit-logged reveal, WORM PDF streaming

## Backend Reference Documents
- [00 — Requirement Understanding & Gaps](../00-requirement-understanding-and-gaps.md)
- [01 — High-Level Design & Architecture](../01-architecture-and-hld.md)
- [02 — Low-Level Design (Services, Data, Cache & IAM)](../02-lld-services-and-data.md)
- [03 — Sequence Diagrams](../03-sequence-diagrams.md)
- [Sample Data Workbook (13 Sheets)](../../data/hrms-sample-data.xlsx)
