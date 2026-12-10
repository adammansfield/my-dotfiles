# Installs Bun in order to run install.ts.
$ErrorActionPreference = 'Stop'

if (Get-Command bun -ErrorAction SilentlyContinue) {
  Write-Host "Bun is already installed: $(bun --version)"
  exit 0
}

Invoke-RestMethod https://bun.sh/install.ps1 | Invoke-Expression

$bunPath = Join-Path $env:USERPROFILE '.bun\bin\bun.exe'
if (Test-Path $bunPath) {
  Write-Host "Installed bun: $(& $bunPath --version)"
  exit 0
}

Write-Warning 'Bun installation indicated success, but bun was not found' -WarningAction Continue
Write-Host 'HINT: Try opening a new terminal and running: bun --version'
exit 1
