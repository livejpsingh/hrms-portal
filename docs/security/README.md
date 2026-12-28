# HRMS security handbook

**Last Updated:** 2026-12-29

For a suspected incident, start with [private reporting and response targets](../../SECURITY.md). Never paste personal data or credentials into a pull request.

| Task | Guide |
| --- | --- |
| Design and review a change | [Secure coding](secure-coding-guidelines.md) |
| Evaluate a scanner finding or dependency update | [Vulnerability management](vulnerability-management.md) |
| Contain and recover from an incident | [Incident response](incident-response.md) |
| Handle credentials and false positives | [Secrets management](secrets-management.md) |
| Protect HR records and logs | [Data protection](data-protection.md) |

## Quarterly review

The owner records the date, reviewer, decisions and next review in the restricted team tracker. Confirm the reporting channel works, sample one closed finding for verification evidence, review overdue fixes and exceptions, check repository access and confirm that expected scanners ran. Repeat after major architecture or release changes. Use Git history for policy revisions and keep incident evidence out of Git.
