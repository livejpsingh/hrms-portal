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

    if (!(Test-Path .local/token)) {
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
        $headers = Get-AdminHeader (Get-Content .local/admin-password)
        $projects = Invoke-RestMethod "$url/api/projects/search?projects=hrms-portal" -Headers $headers
        if (!$projects.components.Count) {
            Invoke-RestMethod "$url/api/projects/create" -Method Post -Headers $headers -Body @{
                project='hrms-portal'
                name='HRMS Portal'
            } | Out-Null
        }
        $result = Invoke-RestMethod "$url/api/user_tokens/generate" -Method Post -Headers $headers -Body @{
            name="hrms-local-$([guid]::NewGuid())"
            type='PROJECT_ANALYSIS_TOKEN'
            projectKey='hrms-portal'
        }
        Set-Content .local/token $result.token -Encoding ascii
    }
    Write-Host "Ready at $url"
} finally { Pop-Location }
