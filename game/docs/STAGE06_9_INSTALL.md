# Ashen Realms Stage 06.9 — Installation

Version: **0.6.9**  
Patch: `Ashen_Realms_STAGE06_9_v0.6.9_PATCH.zip`

## Before installing

1. Stop the local Ashen Realms server.
2. Back up `game\data\ashen-local.sqlite` somewhere outside the repository.
3. Keep the Stage 06.8 patch and the database backup until the new browser review is accepted.

## Install

1. Extract the ZIP into the repository root:

   `C:\Users\Register2-PC\Development\ashen-realms`

   Allow the `game\` files to merge and overwrite when Windows asks. Do not extract inside the `game` folder; the archive already contains it.
2. Open PowerShell in:

   `C:\Users\Register2-PC\Development\ashen-realms\game`
3. Run the full test suite:

   ```powershell
   npm.cmd test
   ```
4. If tests pass, start the local server:

   ```powershell
   npm.cmd start
   ```
5. Open the local game in Chrome and press `Ctrl+F5`.

## Review

- Login with the existing username/password. Confirm Dusahri and all saved progress remain.
- Test Attack and Shadow Strike. After each completed sequence, Dusahri must return to the breathing idle stance.
- Test all five enemies. Wolf bite, slime surge, bandit cleave, stalker pounce and Warden rune strike should be visually distinct.
- Between battles, Restore HP & MP refills both resources to maximum for the displayed Gold cost. Cost is 1 Gold per 10 combined missing HP/MP, rounded up.
- Test insufficient Gold, active encounter blocking, and the free 50% emergency recovery after defeat.

## Important

- **Do not run `db:init`.**
- No migration is included or required; schema remains 4.
- The ZIP does not contain or replace `game\data\ashen-local.sqlite`.
- Existing login, character IDs, XP, levels, Gold and saved progression are preserved. Gold is deducted only when the player explicitly selects paid restoration.
- Do not commit, push or deploy until Dustin approves the Windows Chrome result.
