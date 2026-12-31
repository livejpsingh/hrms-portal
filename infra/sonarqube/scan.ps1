param(
    [string]$Project = 'all'
)

$ErrorActionPreference = 'Stop'
Push-Location -LiteralPath $PSScriptRoot
try {
    $previous = $env:SONAR_TOKEN
    try {
        if (Test-Path .local/global-token) {
            $env:SONAR_TOKEN = (Get-Content .local/global-token -Raw).Trim()
        } elseif (Test-Path .local/token) {
            $env:SONAR_TOKEN = (Get-Content .local/token -Raw).Trim()
        } else {
            throw 'Missing SonarQube token. Run .\infra\sonarqube\setup.ps1 first.'
        }

        $allProjects = @(
            @{ Name = 'api-gateway';               BaseDir = '/usr/src/backend/api-gateway';               Java = $true },
            @{ Name = 'user-iam-service';          BaseDir = '/usr/src/backend/user-iam-service';          Java = $true },
            @{ Name = 'cache-management-service';  BaseDir = '/usr/src/backend/cache-management-service';  Java = $true },
            @{ Name = 'recruitment-service';       BaseDir = '/usr/src/backend/recruitment-service';       Java = $true },
            @{ Name = 'risk-audit-service';        BaseDir = '/usr/src/backend/risk-audit-service';        Java = $true },
            @{ Name = 'bgv-service';               BaseDir = '/usr/src/backend/bgv-service';               Java = $true },
            @{ Name = 'onboarding-docs-service';   BaseDir = '/usr/src/backend/onboarding-docs-service';   Java = $true },
            @{ Name = 'employee-master-service';   BaseDir = '/usr/src/backend/employee-master-service';   Java = $true },
            @{ Name = 'payroll-statutory-service'; BaseDir = '/usr/src/backend/payroll-statutory-service'; Java = $true },
            @{ Name = 'audit-log-service';         BaseDir = '/usr/src/backend/audit-log-service';         Java = $true },
            @{ Name = 'notification-pdf-service';  BaseDir = '/usr/src/backend/notification-pdf-service';  Java = $true },
            @{ Name = 'time-attendance-service';   BaseDir = '/usr/src/backend/time-attendance-service';   Java = $true },
            @{ Name = 'hrms-cache-starter';        BaseDir = '/usr/src/backend/hrms-cache-starter';        Java = $true },
            @{ Name = 'hrms-platform-starter';     BaseDir = '/usr/src/backend/hrms-platform-starter';     Java = $true },
            @{ Name = 'frontend';                  BaseDir = '/usr/src/frontend';                          Java = $false }
        )

        $targets = if ($Project -eq 'all') {
            $allProjects
        } else {
            $allProjects | Where-Object { $_.Name -eq $Project }
        }
        if (!$targets) {
            throw "Unknown project '$Project'. Valid values: all, $($allProjects.Name -join ', ')"
        }

        foreach ($t in $targets) {
            Write-Host "=== Scanning $($t.Name) ==="
            $options = @(
                "-Dsonar.projectBaseDir=$($t.BaseDir)",
                "-Dproject.settings=$($t.BaseDir)/sonar-project.properties"
            )
            if ($t.Java -and (Test-Path "../../backend/$($t.Name)/target/dependency/*.jar")) {
                $options += '-Dsonar.java.libraries=target/dependency/*.jar'
                $options += '-Dsonar.java.test.libraries=target/dependency/*.jar'
            }
            podman compose -f compose.yaml -f compose.podman.yaml run --rm --no-deps scanner @options
            if ($LASTEXITCODE) { throw "Analysis failed for $($t.Name)" }
        }

        Write-Host 'Done! View all projects at http://127.0.0.1:9002/projects'
    } finally {
        $env:SONAR_TOKEN = $previous
    }
} finally { Pop-Location }
