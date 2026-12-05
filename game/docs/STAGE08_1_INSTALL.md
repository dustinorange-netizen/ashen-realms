# Ashen Realms v0.8.1 — Stage 08.1 installation

1. Stop Ashen Realms in PowerShell with `Ctrl+C`.
2. Make a full backup copy of the existing `game/data/` folder.
3. Extract `Ashen_Realms_STAGE08_1_v0.8.1_PATCH.zip` into the existing repository root (the folder containing `game/`), allowing files under `game/` to merge and replace.
4. Do not delete, replace, or extract over the existing `game/data/` folder.
5. Open PowerShell inside the `game/` folder.
6. Run `npm.cmd test`.
7. Only if the full suite passes, run `npm.cmd start`.
8. Refresh Chrome at `http://127.0.0.1:8787/` with `Ctrl+F5` and sign in with the existing account.
9. Confirm that **World Map**, **Introduction**, **Repeatable Hunts**, and **Ashen Camp** appear as separate tabs.
10. Confirm the active fight appears above the tabs. Start an encounter from the World Map and verify the page scrolls to the battle panel.
11. Open **Introduction** to replay the original Forsaken Path. If it has not been completed, **World Map** remains locked until all five introductory encounters are cleared.
12. Open **Ashen Camp** to inspect recovery, the four equipment slots and the General Store.

## Critical database warning

Do **not** run `npm.cmd run db:init`, `db:init`, delete the SQLite database, or replace `game/data/ashen-local.sqlite`. Normal `npm.cmd start` applies migration 007 automatically from schema 6 to schema 7. Migration 007 is additive and tested to preserve existing character and combat data, but a full backup is required before the first startup.

The Stage 08.1 UI changes add no new migration. The patch includes no database, credentials, `.env`, secrets, or `node_modules`. Store prices and bonuses remain first-pass tuning values pending Windows playtesting.
