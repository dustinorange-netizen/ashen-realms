# Ashen Realms Stage 06.8 — Installation

Version: **0.6.8**  
Patch: `Ashen_Realms_STAGE06_8_v0.6.8_PATCH.zip`

## Before installing

1. Stop the local Ashen Realms server.
2. Back up `game\data\ashen-local.sqlite` somewhere outside the repository.
3. Keep the existing Stage 06.7 patch and source backup until the new browser review is accepted.

## Install

1. Extract the ZIP into the repository root:

   `C:\Users\Register2-PC\Development\ashen-realms`

   Allow files under `game\` to merge and overwrite when Windows asks. Do not extract the ZIP inside the `game` folder; the archive already contains that folder.

2. Open PowerShell in:

   `C:\Users\Register2-PC\Development\ashen-realms\game`

3. Run the full test suite:

   ```powershell
   npm.cmd test
   ```

4. If the tests pass, start the local server:

   ```powershell
   npm.cmd start
   ```

5. Open the local game in Chrome and press `Ctrl+F5` for a hard refresh.

## Visual review

Use the existing Dusahri Assassin character. Check idle, Attack, Shadow Strike, enemy retaliation, victory, defeat and flee. The full-body character should change pose inside a fixed battlefield position. Her nameplate must stay level and stationary; the character must not slide across the battlefield as a substitute for an attack.

## Important

- **Do not run `db:init`.**
- No database migration is included or required; schema remains 4.
- The patch does not contain or replace `game\data\ashen-local.sqlite`.
- Existing account, Dusahri character, XP, Gold, equipment state (if any), and combat progression remain in the local database.
- Do not commit, push or deploy until the Windows browser review is approved.
