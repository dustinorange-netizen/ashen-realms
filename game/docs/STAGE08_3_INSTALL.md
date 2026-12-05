# Ashen Realms v0.8.3 — Stage 08.3 installation

This is an overlay patch for **v0.8.2 / database schema 7**. It adds the shared adventure viewport, sequential area encounters, equipment stat breakdown and unequip, and the first ten optional Trial Tower floors.

## Before installing

1. Stop the existing Ashen Realms server with `Ctrl+C`.
2. Make a full backup copy of the entire `game/data/` folder. Keep the backup outside the repository.
3. Confirm the current installed build is v0.8.2 / schema 7. If it is older or newer, stop and ask before applying this patch.

## Install

1. Extract `Ashen_Realms_STAGE08_3_v0.8.3_PATCH.zip` into the existing repository root (the folder containing `game/`), allowing the files under `game/` to merge and replace.
2. Do not delete, replace, rename or extract over the existing `game/data/` folder.
3. Open PowerShell inside `game/`.
4. Run:

```powershell
npm.cmd test
```

Expected result: **127 tests passed**.

5. Only if the entire test suite passes, run:

```powershell
npm.cmd start
```

6. Refresh Chrome at `http://127.0.0.1:8787/` with `Ctrl+F5`.
7. Sign in using the existing account and open Dusahri. Do not create a replacement character.

## What to verify

- The World Map tab replaces the central adventure/battle viewport. It no longer appears underneath a separate battle panel.
- Select Briars and Bone (or another unlocked area). The map should be replaced by that area's five-enemy board.
- Only the first undefeated enemy should be challengeable. A victory unlocks the next. The guardian is fifth.
- Select the next enemy. The battlefield should replace the enemy board. After victory, the area board returns with updated progress.
- Click World Map again to return to the map overview.
- Open the Tower marker. The first three expanded areas are the unlock requirement; Floor 1 should be available if they are cleared.
- The Tower contains ten sequential floors, with an elite on Floor 5 and boss on Floor 10. Rewards are shown on Floors 3, 5, 7 and 10.
- The left profile should show Base + Gear = Total for attributes, Health/Mana maxima, Weapon Power and Defense.
- Each occupied equipment slot should have an Unequip action. Removing gear returns it to inventory and updates the totals.

## Database migration and protection

- Normal `npm.cmd start` applies migration 008 automatically (schema 7 → 8).
- Migration 008 rebuilds the combat encounter table to add validated Trial Tower floor provenance. It preserves old encounter history, active encounters, characters, inventory, equipped gear and request receipts.
- **Do not run `npm.cmd run db:init`, `db:init`, delete the SQLite database, or replace `game/data/ashen-local.sqlite`.**
- The patch contains source, tests, documentation and temporary tower SVG artwork only. It contains no user database, credentials, `.env`, secrets or `node_modules`.

If tests fail, do not start the server. Keep the backup and send the complete PowerShell output.
