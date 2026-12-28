# HRMS Portal security policy

## Report a vulnerability privately

Contact the repository owner **@livejpsingh** through an established private organizational channel. If you lack that contact, ask your project lead for a confidential introduction without describing the vulnerability. Do not post details in GitHub issues, pull requests, shared chat, CI logs or public repositories.

For suspected employee data exposure, active misuse or a leaked credential, escalate immediately. Stop testing and report what you already know. Do not wait for a complete reproduction.

Include the affected service, commit or image digest, environment, time and time zone, expected and observed behavior, affected roles, likely impact and a safe reproduction using synthetic records. Include a private reply channel. Remove personal data, credentials, tokens, cookies and sensitive log content from evidence.

## Supported versions

Security fixes target the current `main` branch. There are no separately maintained release lines or promised backports. Report issues in any deployed build and include its exact revision. Component versions alone may identify several builds. Maintainers review this policy when creating a release branch.

## Triage and response targets

The owner acknowledges the report, assigns a maintainer and evaluates severity using CVSS and business impact. Active exploitation, cross-tenant access or exposure of payroll or identity records can raise priority. Targets run from receipt. Hours and days are elapsed time unless marked as business days.

| Severity | CVSS guide | Acknowledge within | Remediation target |
| --- | --- | --- | --- |
| Critical | 9.0-10.0 | 4 hours | 48 hours |
| High | 7.0-8.9 | 24 hours | 7 days |
| Medium | 4.0-6.9 | 3 business days | 30 days |
| Low | 0.1-3.9 | 5 business days | 90 days |

The owner communicates the triage decision privately. For accepted reports, agree on the next update date, share material changes and flag any expected delay with interim mitigations and a revised date. For duplicates or declined reports, explain the reason and invite new evidence. Confirm remediation after verification. Coordinate disclosure timing with the owner before sharing technical details.

## Authorized testing and data handling

Use isolated local environments, synthetic data and accounts you control. Obtain explicit authorization for any other environment. Do not disrupt services, access other people's records, test third-party systems or retain sensitive data. This policy grants no additional access.

Keep credentials out of source control and reports. Revoke or rotate exposed credentials immediately, even if the commit was removed. Restrict access to logs and artifacts. Use the [security handbook](docs/security/README.md) for incident handling, data protection, dependency reviews and developer checks.

## Ownership and review

The repository owner coordinates incidents and reviews this policy quarterly and after significant incidents or release changes. Service maintainers implement fixes and regression tests. Reviewers verify the change and supporting evidence.

Last reviewed 2026-12-29. Initial HRMS policy replaces the template. Subsequent revisions are tracked in Git.
