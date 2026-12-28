# Prototype and local portal comparison

**Last Updated:** 2026-12-29

Compared docs/ui-prototype/index.html and the Angular portal on localhost:4200 in headless Chrome at 1440 × 900. All prototype screens rendered using the prototype navigation function. The live check used Keycloak SSO with a temporary super admin, direct route navigation, profile menu inspection and visible controls. The temporary account was removed and its absence verified.

| Screen | Route | Browser observation |
| --- | --- | --- |
| 01 | /login | Same heading. Live SSO worked. The prototype simulates role selection. |
| 02 | /dashboard/user | Super admin redirected to the admin dashboard. Prototype permits this role. Angular route limits access to employee, manager, product manager and finance. |
| 03 | /dashboard/admin | Command Center opened. Profile menu contained Manage Account, Change Photo and Sign Out. |
| 04 | /recruitment/jds | Create Requisition visible. Candidate actions also appeared. |
| 05 | /recruitment/candidates | Pre-onboarding and BGV trigger visible alongside requisition creation. |
| 06 | /risk-audit/queue | Approve, Exception and Reject visible. |
| 07 | /bgv/cases | Lookup available. No matching Verify SHA-256 or Report PDF actions found in the Angular screen. |
| 08 | /onboarding/documents | Both offer and appointment PDF actions visible. |
| 09 | /employees/directory | Profile and PAN controls visible. Initial employee lookup returned 404 for the unlinked temporary admin. |
| 10 | /payroll/console | Batch queue visible. Separate ECR export and Form 16 bulk actions absent. |
| 11 | /payroll/my-payslips | Year selection visible. No print payslip or Form 16 download action found. |
| 12 | /time/timesheets | Submit, approve, reject and refresh visible. |
| 13 | /offboarding/fnf | Resignation, approve and hold visible. Maker-checker behavior unverified. |
| 14 | /admin/cache | Per-policy eviction visible. Global eviction and Keycloak sync absent. |
| 15 | /admin/audit-logs | Log filtering visible. Compliance CSV export absent. |

The live routes for 04/05, 10/11 and 14/15 share controls. Confirm the intended role matrix and action separation before changing access. The previous local run also recorded 403 responses on three unlinked employee screens. Retest with a linked employee fixture. Visible controls do not establish successful submissions, downloads or persistence. Mobile layouts and pixel-level similarity were outside this check.
## Follow-up after priority fixes

The table above records the initial comparison. The following results supersede those findings for the updated local deployment.

- A temporary linked employee completed Keycloak login and received HTTP 200 for profile, timesheets and payslips. The last two were empty lists for the fixture. A separate unlinked account received clear account-linking messages. The employee was redirected from the admin dashboard. All temporary user and employee records were removed.
- The super admin could open the user dashboard. Recruitment and candidates, payroll and payslips, and cache and audit rendered distinct controls. Cache navigation is restricted to super admins. Reloading the signed-in user's Keycloak roles succeeded. This does not provision or synchronize the entire realm.
- Chrome downloaded nonempty ECR, BGV summary PDF and audit CSV files. The ECR endpoint covers all entities for the selected month. The audit CSV includes the currently loaded results. BGV verification computes the local file's SHA-256 in the browser. It does not retrieve the original WORM object. The PDF is a single-page summary.
- At a 390 px viewport, no document-level horizontal overflow was detected on the tested employee and admin routes. Tables may scroll within their cards.
- The Angular production build, seven Angular tests and the Maven package run for gateway, employee and payroll with dependencies passed. JaCoCo was disabled. The four changed application images were rolled out on the original local cluster. These local tags are runtime overrides. Rebuild and import the changed images before reapplying manifests elsewhere.
- Final settlement decisions require a stored maker, an independent authorized checker and remarks. The employee schema now has nullable maker_id and checker_id columns on offboarding_case. Existing cases without a verified maker cannot be approved. Verify historical ownership before backfilling. Approval and hold transitions were tested with a mocked repository.
- For issued Form 16 PDFs, mount a trusted read-only archive into the payroll service and configure HRMS_FORM16_DIRECTORY to its root. The expected relative path is <employeeId>/<form16DocId>.pdf. The service checks ownership against payroll records. File access was unit tested with a temporary fixture. No signed archive is mounted locally. The existing payroll batch response does not establish that a signing job ran. Bulk signing requires an actual signing provider.
- No real payroll runs, settlement decisions, cache evictions, PDF signing or realm-wide role changes were performed. Payslip printing and file checksum matching were not exercised with real documents.
