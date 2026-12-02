# Stage 04 Windows installation checklist

This patch is for the existing repository at `$HOME\Development\ashen-realms`. The ZIP contains paths beginning with `game\`; extract it into the repository root, not into the `game` subfolder.

1. Stop the local game server with Ctrl+C. Do not copy the database while the server is running.
2. Back up the local player database to the Desktop:

```powershell
Set-Location "$HOME\Development\ashen-realms"
$database = Join-Path $PWD "game\data\ashen-local.sqlite"
if (-not (Test-Path $database)) { throw "Local player database not found. Stop and ask for help." }
$backup = Join-Path $env:USERPROFILE ("Desktop\ashen-local-before-stage04-" + (Get-Date -Format "yyyyMMdd-HHmmss") + ".sqlite")
Copy-Item -LiteralPath $database -Destination $backup
Get-Item $backup | Format-List FullName,Length
```

3. Save `Ashen_Realms_STAGE04_v0.4.0_PATCH.zip` to your Downloads folder, then extract it into the repository root:

```powershell
Expand-Archive -LiteralPath "$HOME\Downloads\Ashen_Realms_STAGE04_v0.4.0_PATCH.zip" -DestinationPath "$HOME\Development\ashen-realms" -Force
```

4. Run the automated tests before migrating your local database:

```powershell
Set-Location "$HOME\Development\ashen-realms\game"
npm.cmd test
if ($LASTEXITCODE -ne 0) { throw "Tests failed. Do not migrate or start the server." }
```

Expected build result: 52 tests, zero failures.

5. Apply the additive schema 004 migration:

```powershell
npm.cmd run db:init
```

Expected output: `ASHEN_STAGE04_DB_READY: schema 4`.

6. Start the local game:

```powershell
npm.cmd start
```

Open `http://127.0.0.1:8787/`, sign in with your existing local account, and confirm Dusahri is still present. Her existing level, XP, gold, class and name must remain unchanged; the migration initializes persistent health/mana to her derived maximum. Try a starter enemy only after confirming the roster.

Do not commit or push Stage 04 until the Windows tests, database migration and browser combat check are reviewed. Do not deploy publicly.
