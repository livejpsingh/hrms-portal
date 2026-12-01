-- PostgreSQL 16 Initialization Script for HRMS Enterprise Portal
-- Creates Keycloak database and dedicated per-service databases (Database-per-Service pattern)

CREATE DATABASE keycloak;
CREATE DATABASE hrms_iam_db;
CREATE DATABASE hrms_cache_meta_db;
CREATE DATABASE hrms_recruitment_db;
CREATE DATABASE hrms_risk_db;
CREATE DATABASE hrms_bgv_db;
CREATE DATABASE hrms_onboarding_db;
CREATE DATABASE hrms_employee_db;
CREATE DATABASE hrms_payroll_db;
CREATE DATABASE hrms_time_db;
CREATE DATABASE hrms_notif_db;
CREATE DATABASE hrms_audit_db;
