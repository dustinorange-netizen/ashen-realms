# Ashen Realms Stage 06 v0.6.0 — Windows installation

This is an additive visual patch for the existing `$HOME\Development\ashen-realms` repository. It does not contain or modify the local player database.

1. Stop the local game server with Ctrl+C. Do not close or delete the repository.
2. Leave `game/data/ashen-local.sqlite` untouched. Do not run `db:init`.
3. Save `Ashen_Realms_STAGE06_v0.6.0_PATCH.zip` in Downloads.
4. Extract the ZIP into the repository root, not into the `game` folder:

```powershell
Set-Location "$HOME\Development\ashen-realms"
Expand-Archive -LiteralPath "$HOME\Downloads\Ashen_Realms_STAGE06_v0.6.0_PATCH.zip" -DestinationPath "$HOME\Development\ashen-realms" -Force
```

5. Run the automated tests:

```powershell
Set-Location "$HOME\Development\ashen-realms\game"
npm.cmd test
if ($LASTEXITCODE -ne 0) { throw "Tests failed. Stop here." }
```

Expected: 57 passed, 0 failed.

6. Start the existing local game:

```powershell
npm.cmd start
```

7. Open `http://127.0.0.1:8787/`, sign in with the existing local account, and verify Dusahri and her saved XP, gold, level, health and mana remain intact.
8. Start an Ash Wolf encounter. Review Dusahri's idle, Shadow Strike, enemy hit/retaliation, damage number, atmospheric effects and victory presentation. Also preview the other four enemy types, especially the larger Grave Warden.

No `db:init` command is required. The database remains schema 4. Do not commit or push until the Windows test output and browser review are checked.
