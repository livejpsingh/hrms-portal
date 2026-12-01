# Frontend Documentation — Angular 19+ & Tailwind CSS HRMS Portal

This folder contains the complete **Frontend Architecture, Requirement Understanding, Screen/Feature Specifications, Tailwind CSS Design System, API Contracts, and Security/Compliance Standards** for the Enterprise HRMS Portal.

## Frontend Documentation Index

1. **[01 — Frontend Requirement Understanding & UX Specification](01-frontend-requirement-and-ux-spec.md)**
   - Single-screen Login -> Keycloak SSO (OIDC + SAML 2.0) entry flow
   - RBAC-driven Admin & Employee/User Dashboards
   - End-to-end Feature & Screen mapping to Backend `FR-01`–`FR-15`
2. **[02 — Angular Architecture, Folder Structure & Tailwind CSS Design System](02-angular-architecture-and-tailwind-structure.md)**
   - Modular folder layout (`features/`, `screens/`, `styles/`, `core/`, `shared/`)
   - Uniform Tailwind CSS configuration, design tokens, and component patterns
   - Signals state management, RBAC Route Guards, and `*hasRole` directives
3. **[03 — Frontend-to-Backend API Contracts (Request & Response)](03-frontend-api-contracts.md)**
   - Complete REST API contracts routed via Spring Boot 4.2.0 API Gateway -> Dapr
   - Exact Headers, Request Payloads, Response DTOs, and Error envelopes
4. **[04 — Frontend Security & Compliance Specification (High Priority)](04-frontend-security-and-compliance.md)**
   - OAuth 2.0 PKCE + SAML 2.0 token handling, CSP, XSS/CSRF/CORS
   - DPDP Act / GDPR PII masking, audit-logged reveal, WORM PDF streaming

## Backend Reference Documents
- [00 — Requirement Understanding & Gaps](../00-requirement-understanding-and-gaps.md)
- [01 — High-Level Design & Architecture](../01-architecture-and-hld.md)
- [02 — Low-Level Design (Services, Data, Cache & IAM)](../02-lld-services-and-data.md)
- [03 — Sequence Diagrams](../03-sequence-diagrams.md)
- [Sample Data Workbook (13 Sheets)](../../data/hrms-sample-data.xlsx)
