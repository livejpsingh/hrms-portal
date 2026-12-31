$ErrorActionPreference = 'Stop'
Push-Location -LiteralPath $PSScriptRoot
try {
    if (!(Test-Path .env)) {
        "SONAR_DB_PASSWORD=$([guid]::NewGuid().ToString('N'))" | Set-Content .env -Encoding ascii
    }
    if (!(Select-String -Path .env -Pattern '^SONAR_DB_PASSWORD=\S+$' -Quiet)) {
        throw 'Restore the database password in infra/sonarqube/.env before starting.'
    }
    podman compose -f compose.yaml -f compose.podman.yaml up -d
    if ($LASTEXITCODE) { throw 'Podman startup failed' }

    $url = 'http://127.0.0.1:9002'
    $deadline = (Get-Date).AddMinutes(6)
    do {
        Start-Sleep 5
        try { $status = (Invoke-RestMethod "$url/api/system/status" -TimeoutSec 5).status }
        catch { $status = 'STARTING' }
        if ((Get-Date) -gt $deadline) { throw 'Check podman compose -f compose.yaml -f compose.podman.yaml logs sonarqube' }
    } until ($status -eq 'UP')

    New-Item -ItemType Directory -Force .local | Out-Null
    function Get-AdminHeader($password) {
        $encoded = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes("admin:$password"))
        return @{Authorization="Basic $encoded"}
    }
    if (!(Test-Path .local/admin-password)) {
        $password = [guid]::NewGuid().ToString('N') + 'Aa1!'
        Invoke-RestMethod "$url/api/users/change_password" -Method Post -Headers (Get-AdminHeader 'admin') -Body @{
            login='admin'
            previousPassword='admin'
            password=$password
        } | Out-Null
        Set-Content .local/admin-password $password -Encoding ascii
    }
    $headers = Get-AdminHeader (Get-Content .local/admin-password -Raw).Trim()

    $projectDefs = @(
        @{ Key = 'hrms-api-gateway';               Name = 'HRMS API Gateway' },
        @{ Key = 'hrms-user-iam-service';          Name = 'HRMS User IAM Service' },
        @{ Key = 'hrms-cache-management-service';  Name = 'HRMS Cache Management Service' },
        @{ Key = 'hrms-recruitment-service';       Name = 'HRMS Recruitment Service' },
        @{ Key = 'hrms-risk-audit-service';        Name = 'HRMS Risk Audit Service' },
        @{ Key = 'hrms-bgv-service';               Name = 'HRMS BGV Service' },
        @{ Key = 'hrms-onboarding-docs-service';   Name = 'HRMS Onboarding Docs Service' },
        @{ Key = 'hrms-employee-master-service';   Name = 'HRMS Employee Master Service' },
        @{ Key = 'hrms-payroll-statutory-service'; Name = 'HRMS Payroll Statutory Service' },
        @{ Key = 'hrms-audit-log-service';         Name = 'HRMS Audit Log Service' },
        @{ Key = 'hrms-notification-pdf-service';  Name = 'HRMS Notification PDF Service' },
        @{ Key = 'hrms-time-attendance-service';   Name = 'HRMS Time Attendance Service' },
        @{ Key = 'hrms-cache-starter';             Name = 'HRMS Cache Starter' },
        @{ Key = 'hrms-platform-starter';          Name = 'HRMS Platform Starter' },
        @{ Key = 'hrms-frontend';                  Name = 'HRMS Frontend (Angular)' }
    )
    foreach ($p in $projectDefs) {
        $existing = Invoke-RestMethod "$url/api/projects/search?projects=$($p.Key)" -Headers $headers
        if (!$existing.components.Count) {
            Invoke-RestMethod "$url/api/projects/create" -Method Post -Headers $headers -Body @{
                project=$p.Key
                name=$p.Name
            } | Out-Null
            Write-Host "Created SonarQube project: $($p.Key)"
        }
    }

    if (!(Test-Path .local/global-token)) {
        $result = Invoke-RestMethod "$url/api/user_tokens/generate" -Method Post -Headers $headers -Body @{
            name="hrms-global-local-$([guid]::NewGuid())"
            type='GLOBAL_ANALYSIS_TOKEN'
        }
        Set-Content .local/global-token $result.token -Encoding ascii
    }
    Write-Host "Ready at $url ($($projectDefs.Count) projects configured)"
} finally { Pop-Location }
