# Local SonarQube

Start Podman Desktop with Linux containers. From PowerShell in the repository root run

```powershell
.\infra\sonarqube\setup.ps1
```

The separate Compose project starts SonarQube Community and PostgreSQL 16. The first startup can take several minutes. Open the [HRMS dashboard](http://127.0.0.1:9002/dashboard?id=hrms-portal). Sign in as `admin` with the generated password in `infra/sonarqube/.local/admin-password`. Keep this file, the project token in `.local/token` and the database password in the adjacent `.env` private. All three files are ignored by Git.

To copy the local admin password without printing it, run this from the repository root.

```powershell
Get-Content infra/sonarqube/.local/admin-password | Set-Clipboard
```

For the separate Splunk admin account, see the [local Splunk sign-in instructions](../splunk/README.md).

## Refresh and scan

Use JDK 25 and Maven to compile all modules and generate JaCoCo reports and copy dependency JARs for Java type resolution. With frontend dependencies and Chrome installed, run Angular tests for LCOV coverage. If the compiled classes and reports are already current, run just the last command.

```powershell
mvn -f backend/pom.xml clean test dependency:copy-dependencies
Push-Location frontend
npx ng test --watch=false --browsers=ChromeHeadless --code-coverage --karma-config=karma.sonar.cjs
Pop-Location
.\infra\sonarqube\scan.ps1
```

The scanner reads the backend and frontend source and build outputs through read-only mounts. It skips Git blame because the repository metadata is outside the container. Refresh the dashboard after background processing completes.

Stop the stack from the repository root with `podman compose -f infra/sonarqube/compose.yaml -f infra/sonarqube/compose.podman.yaml down`. Named volumes preserve history. Rerun setup to start again. Keep the volumes and credentials together.
