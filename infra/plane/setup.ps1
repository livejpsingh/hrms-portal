$ErrorActionPreference = 'Stop'

$installDir = Join-Path $PSScriptRoot '.local\plane-app'
$composePath = Join-Path $installDir 'docker-compose.yaml'
$envPath = Join-Path $installDir 'plane.env'

if ((Test-Path -LiteralPath $composePath) -or (Test-Path -LiteralPath $envPath)) {
    throw "Plane files already exist under $installDir. Keep the current data and configuration; use the documented upgrade procedure instead of setup.ps1."
}

New-Item -ItemType Directory -Force -Path $installDir | Out-Null
$headers = @{ 'User-Agent' = 'hrms-portal-local-plane-setup' }
$release = Invoke-RestMethod -Uri 'https://api.github.com/repos/makeplane/plane/releases/latest' -Headers $headers
if ($release.prerelease -or !$release.tag_name) {
    throw 'GitHub did not return a stable Plane release.'
}

$baseUrl = "https://github.com/makeplane/plane/releases/download/$($release.tag_name)"
Invoke-WebRequest -Uri "$baseUrl/docker-compose.yml" -OutFile $composePath
Invoke-WebRequest -Uri "$baseUrl/variables.env" -OutFile $envPath

$content = [System.IO.File]::ReadAllText($envPath)
if (!$content.StartsWith('APP_DOMAIN=') -or $content -notmatch '(?m)^SECRET_KEY=') {
    Remove-Item -LiteralPath $composePath, $envPath -Force
    throw "The downloaded Plane release files were not valid. Release: $($release.tag_name)"
}

function New-Secret {
    param([int]$Bytes = 32)
    $buffer = [byte[]]::new($Bytes)
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try { $rng.GetBytes($buffer) } finally { $rng.Dispose() }
    return ([BitConverter]::ToString($buffer) -replace '-', '').ToLowerInvariant()
}

function Set-EnvValue {
    param([string]$Key, [string]$Value)
    $script:content = [regex]::Replace(
        $script:content,
        "(?m)^$([regex]::Escape($Key))=.*$",
        [System.Text.RegularExpressions.MatchEvaluator]{ param($match) "$Key=$Value" },
        1
    )
}

Set-EnvValue 'APP_DOMAIN' 'localhost'
Set-EnvValue 'APP_RELEASE' $release.tag_name
Set-EnvValue 'LISTEN_HTTP_PORT' '3100'
Set-EnvValue 'LISTEN_HTTPS_PORT' '31443'
Set-EnvValue 'WEB_URL' 'http://localhost:3100'
Set-EnvValue 'CORS_ALLOWED_ORIGINS' 'http://localhost:3100'
Set-EnvValue 'POSTGRES_PASSWORD' (New-Secret)
Set-EnvValue 'RABBITMQ_PASSWORD' (New-Secret)
Set-EnvValue 'SECRET_KEY' (New-Secret 64)
Set-EnvValue 'LIVE_SERVER_SECRET_KEY' (New-Secret 64)
Set-EnvValue 'AWS_ACCESS_KEY_ID' (New-Secret 16)
Set-EnvValue 'AWS_SECRET_ACCESS_KEY' (New-Secret 32)

[System.IO.File]::WriteAllText($envPath, $content, [System.Text.UTF8Encoding]::new($false))
Write-Host "Prepared Plane Community $($release.tag_name) under $installDir"
Write-Host 'Generated local secrets are stored in the ignored plane.env file.'
Write-Host 'Start it with .\infra\plane\start.ps1'
