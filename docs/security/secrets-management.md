# Secrets management

**Last Updated:** 2026-12-29

Use distinct credentials per service and environment. Shared deployments should obtain secrets from Vault or an approved secret manager under a scoped workload identity. Restrict CI credentials to the job that needs them. Never expose them to untrusted PR code.

Keep local credentials in ignored files such as `infra/.env`, `infra/splunk/.env.defaults.json`, `infra/sonarqube/.env` and `infra/sonarqube/.local/`. Keep credentials and persistent volumes together when restoring a local stack. Never promote development defaults to shared environments.

Check paths before staging without displaying values.

```powershell
git check-ignore infra/.env infra/splunk/.env.defaults.json infra/sonarqube/.env infra/sonarqube/.local/token
git diff --cached --name-only
```

## Respond to an alert

- Review the reported revision privately, including earlier PR commits. Treat an uncertain finding as an exposure until investigated.
- For a real exposure, notify the owner, revoke or rotate immediately, update consumers, verify the old credential fails and review access logs. Coordinate history cleanup separately with maintainers.
- For a false positive, verify the expression contains no usable value, record the rationale privately and have an authorized reviewer classify the specific incident. Recheck the PR. Avoid blanket exclusions or disabling scanning.
