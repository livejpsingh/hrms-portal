# Secure coding checklist

**Last Updated:** 2026-12-29

Use this checklist when changing the Angular client, Spring services or gateway.

- Validate the expected Keycloak issuer, audience and token lifetime at the trust boundary. Enforce permissions at the service for each operation and record. Derive identity from verified claims. Angular route guards are a user interface feature.
- Test a permitted employee, a different employee, an unauthenticated caller and an authorized manager using synthetic fixtures. Verify denied updates leave the database and downstream events unchanged.
- Allowlist writable request fields. Keep salary, role and approval fields out of self-service updates. Use parameterized queries and explicit response models. Check bulk downloads and exports against the same authorization rules as single-record reads.
- Keep Angular escaping enabled. Avoid bypassing sanitization. Restrict upload types and sizes, generate storage keys server-side and authorize every download.
- Validate event payloads and tenant scope before processing Kafka messages. Use least-privilege database and broker identities. Return safe errors with correlation IDs.
- Review Containerfile base images, runtime privileges, mounted secrets and exposed ports. Keep development shortcuts out of shared environments.

Run `mvn -f backend/pom.xml verify` and the relevant frontend tests. Include evidence of the allowed and denied paths in the PR using synthetic identifiers. See [data protection](data-protection.md).
