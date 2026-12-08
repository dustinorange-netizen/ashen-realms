# Close the running Ashen Realms server with Ctrl+C BEFORE running this block.
$ErrorActionPreference = 'Stop'
$repo = Join-Path $env:USERPROFILE 'Development\ashen-realms'
$zip = Join-Path $env:USERPROFILE 'Downloads\Ashen_Realms_STAGE09_6P5_CUMULATIVE_WINDOWS_PLAYTEST.zip'
$game = Join-Path $repo 'game'
$db = Join-Path $game 'data\ashen-local.sqlite'
if (!(Test-Path -LiteralPath $zip -PathType Leaf)) { throw "ZIP not found: $zip" }
if (!(Test-Path -LiteralPath $db -PathType Leaf)) { throw "Existing save not found: $db. Do not initialize a new database." }
if (Get-NetTCPConnection -LocalPort 8787 -State Listen -ErrorAction SilentlyContinue) { throw 'Stop the local server first (port 8787 is listening).' }
$version = (Get-Content -LiteralPath (Join-Path $game 'package.json') -Raw | ConvertFrom-Json).version
if ($version -notmatch '^0\.9\.5-map\.(\d+)$' -or [int]$Matches[1] -lt 12 -or [int]$Matches[1] -gt 24) { throw "Unexpected installed version: $version. Contact ChatGPT before overlaying." }
$backupRoot = Join-Path $env:USERPROFILE 'Development\AshenRealmsBackups'
New-Item -ItemType Directory -Path $backupRoot -Force | Out-Null
$backup = Join-Path $backupRoot ('game-before-6P5-' + (Get-Date -Format 'yyyyMMdd-HHmmss-fff'))
if (Test-Path -LiteralPath $backup) { throw "Backup path already exists: $backup" }
Copy-Item -LiteralPath $game -Destination $backup -Recurse
$copyDb = Join-Path $backup 'data\ashen-local.sqlite'
if ((Get-FileHash -LiteralPath $db).Hash -ne (Get-FileHash -LiteralPath $copyDb).Hash) { throw 'Backup verification failed. No overlay applied.' }
Write-Host "Backup saved at $backup"
Set-Location -LiteralPath $repo
Expand-Archive -LiteralPath $zip -DestinationPath $repo -Force
Set-Location -LiteralPath $game
$version = (Get-Content -LiteralPath 'package.json' -Raw | ConvertFrom-Json).version
if ($version -ne '0.9.5-map.24') { throw "Incorrect installed version: $version" }
if ((Get-FileHash -LiteralPath $db).Hash -ne (Get-FileHash -LiteralPath $copyDb).Hash) { throw 'Save changed during overlay. Do not start the server.' }
Write-Host "Installed $version. Running tests..."
npm.cmd test
if ($LASTEXITCODE -ne 0) { throw 'Tests failed. Do not launch. Send the failed test output.' }
npm.cmd start
