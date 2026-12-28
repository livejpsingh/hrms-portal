# HRMS database migrations

Each of the 11 database-backed services owns its own PostgreSQL database and migration history. The gateway has no application database. Keycloak manages its own schema and login credentials.

Spring Boot runs Flyway before Hibernate validation and before the application accepts requests. The files are packaged from each service's `src/main/resources/db/migration/` directory.

| Version | Empty database | Existing Hibernate schema without Flyway history |
|---|---|---|
| `V1__create_schema.sql` | Creates tables and constraints | Flyway records baseline 1 without running V1 |
| `V2__seed_initial_data.sql` | Inserts initial MVP records | Checks existing keys and fills missing seed data |

Later starts validate checksums and apply pending versions only. Deleting a seeded record does not cause it to reappear at every restart. Hibernate uses `validate`. A missing table or incompatible column can prevent startup.

## Database inventory

| Service | Database | Initial records |
|---|---|---:|
| audit-log-service | hrms_audit_db | 3 |
| bgv-service | hrms_bgv_db | 12 |
| cache-management-service | hrms_cache_meta_db | 3 |
| employee-master-service | hrms_employee_db | 16 |
| notification-pdf-service | hrms_notif_db | 4 |
| onboarding-docs-service | hrms_onboarding_db | 3 |
| payroll-statutory-service | hrms_payroll_db | 12 |
| recruitment-service | hrms_recruitment_db | 5 |
| risk-audit-service | hrms_risk_db | 3 |
| time-attendance-service | hrms_time_db | 4 |
| user-iam-service | hrms_iam_db | 6 |

The 71 initial records reproduce the MVP Java fixtures. Existing data can increase the counts. V2 preserves populated employee and offboarding fields, fills blank demo profile attributes, and handles the legacy BGV case with no reports. Audit seeds require an empty audit table. Notification seeds skip recipients with existing notifications.

## Add a migration

1. Add a new file such as `V3__add_employee_index.sql` under the affected service. Use the next unused integer for that service and two underscores. Leave applied scripts unchanged.
2. Use PostgreSQL SQL, explicit column lists and stable business keys. Include schema changes before dependent data changes. Do not put passwords or live employee data into the scripts.
3. Rebuild the changed service from the repository root, for example `backend\start-service.bat employee-master-service --build`. A plain restart cannot pick up an SQL file added after the image was built.
4. Check the service startup logs and run the following query in the service database.

```sql
SELECT installed_rank, version, description, type, installed_on, success
FROM flyway_schema_history
ORDER BY installed_rank;
```

Run `./backend/test-seed-migrations.ps1` in PowerShell with Podman running to test V1 and two passes of V2 on disposable PostgreSQL 16. This regression test checks initial counts and duplicate prevention independently of Flyway history.

## Deployment considerations

The PostgreSQL initialization script provisions databases only on the first volume initialization. For an existing environment, verify the database names and the legacy schema before enabling automatic baselining. This MVP assumes every nonempty database without history already matches V1. A partial schema needs reconciliation before migration. Back up persistent data before upgrades. Never delete Flyway history or edit recorded checksums to force a rerun.

These migrations include demo data, as the old startup seeders did. Keep this deployment limited to MVP environments. Separate demo fixtures from production migrations before introducing a production database.
