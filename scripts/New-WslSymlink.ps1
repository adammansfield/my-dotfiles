#Requires -RunAsAdministrator

$linkPath = 'C:\wsl'
$targetPath = '\\wsl$\Ubuntu\home\adam\'

if (Test-Path $linkPath)
{
  Write-Warning "$linkPath already exists"
  exit
}

New-Item -Path $linkPath -ItemType SymbolicLink -Value $targetPath
