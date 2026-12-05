# Ashen Realms Stage 06.1 — Windows installation

1. Stop the local server with Ctrl+C.
2. Do not delete, replace, or move `game/data/ashen-local.sqlite`. Do not run `db:init`.
3. Extract `Ashen_Realms_STAGE06_1_v0.6.1_PATCH.zip` into the repository root: `$HOME\Development\ashen-realms`.
4. Run the tests:

```powershell
Set-Location "$HOME\Development\ashen-realms\game"
npm.cmd test
if ($LASTEXITCODE -ne 0) { throw "Tests failed. Stop here." }
```

Expected: all tests pass.

5. Start the game:

```powershell
npm.cmd start
```

6. Refresh `http://127.0.0.1:8787/` with Ctrl+F5. Sign in using the existing account and inspect Dusahri's profile portrait and the player character in the Ash Wolf encounter.

No database migration, no `db:init`, no reset, no commit/push and no deployment.
