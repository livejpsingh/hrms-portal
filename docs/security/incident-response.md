# Incident response

**Last Updated:** 2026-12-29

1. **Report.** Contact the owner through the [private reporting process](../../SECURITY.md). For active misuse or data exposure, also engage the designated internal incident lead immediately.
2. **Triage.** The owner assigns an incident lead and records timestamps, environment, impacted services, observed scope and severity in restricted storage. Set a next update time and identify who can authorize containment.
3. **Contain.** Authorized operators isolate affected workloads or disable the affected access path. Follow [credential rotation](secrets-management.md) when applicable. Preserve relevant audit evidence with restricted access before destructive cleanup.
4. **Assess.** Identify exposed fields, affected populations and time window using minimal evidence. Engage the organization's privacy and legal contacts promptly to assess notification duties. Internal remediation targets do not set legal deadlines.
5. **Recover.** Deploy a reviewed fix, verify permissions with synthetic accounts and monitor recurrence. Confirm affected credentials are invalid and dependent services are healthy before restoring access.
6. **Close.** Record the timeline, decisions, verified recovery, remaining risk, owners and due dates. Update the reporter privately. Schedule a review and track preventive work without publishing incident details.
