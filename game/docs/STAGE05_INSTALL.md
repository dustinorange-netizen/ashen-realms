# Stage 05 Windows installation

This is an additive presentation patch for the existing `$HOME\Development\ashen-realms` repository.

1. Stop the local game server with Ctrl+C.
2. Keep the current database untouched. Stage 05 does not include or migrate it.
3. Save `Ashen_Realms_STAGE05_v0.5.0_PATCH.zip` in Downloads.
4. Extract the ZIP into the repository root, not into the `game` folder:

```powershell
Set-Location "$HOME\Development\ashen-realms"
Expand-Archive -LiteralPath "$HOME\Downloads\Ashen_Realms_STAGE05_v0.5.0_PATCH.zip" -DestinationPath "$HOME\Development\ashen-realms" -Force
```

5. Run the tests:

```powershell
Set-Location "$HOME\Development\ashen-realms\game"
npm.cmd test
if ($LASTEXITCODE -ne 0) { throw "Tests failed. Stop here." }
```

6. Start the existing local game:

```powershell
npm.cmd start
```

7. Open `http://127.0.0.1:8787/`, sign in with the existing local account, and verify Dusahri and her saved XP/gold/level remain unchanged. Check the roster portrait, class art, enemy cards and active battle art.

No `db:init` command is required. The database remains schema 4. Do not commit or push until the Windows test output and browser review are checked.
