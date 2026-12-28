$ErrorActionPreference = 'Stop'
Push-Location -LiteralPath $PSScriptRoot
try {
    $previous = $env:SONAR_TOKEN
    try {
        $env:SONAR_TOKEN = Get-Content .local/token
        $options = @()
        if (Test-Path '../../backend/*/target/dependency/*.jar') {
            $options += '-Dsonar.java.libraries=backend/*/target/dependency/*.jar'
            $options += '-Dsonar.java.test.libraries=backend/*/target/dependency/*.jar'
        }
        podman compose -f compose.yaml -f compose.podman.yaml run --rm --no-deps scanner @options
        if ($LASTEXITCODE) { throw 'Analysis failed' }
        Write-Host 'http://127.0.0.1:9002/dashboard?id=hrms-portal'
    } finally {
        $env:SONAR_TOKEN = $previous
    }
} finally { Pop-Location }
