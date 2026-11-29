# Starts the API on http://localhost:5080 for local development (SQL Server: localhost\SQL2025).
# Admin credentials for first start are read from dev-admin.local.env (git-ignored).
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$envFile = Join-Path $PSScriptRoot 'dev-admin.local.env'
if (Test-Path $envFile) {
    Get-Content $envFile | Where-Object { $_ -match '^\s*([^#=]+)=(.*)$' } | ForEach-Object {
        [Environment]::SetEnvironmentVariable($Matches[1].Trim(), $Matches[2].Trim())
    }
}
dotnet run --project src/AlMostafa.API --launch-profile http
