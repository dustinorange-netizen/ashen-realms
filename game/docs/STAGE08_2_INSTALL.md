# Ashen Realms v0.8.2 — Stage 08.2 installation

This is a small overlay patch for the existing **v0.8.1 / schema 7** installation. It changes only the interface and version metadata. It does not add a database migration.

1. Stop Ashen Realms in PowerShell with `Ctrl+C`.
2. Make a full backup copy of the existing `game/data/` folder.
3. Extract `Ashen_Realms_STAGE08_2_v0.8.2_PATCH.zip` into the existing repository root (the folder containing `game/`), allowing files under `game/` to merge and replace.
4. Do not delete, replace, or extract over the existing `game/data/` folder.
5. Open PowerShell inside the `game/` folder.
6. Run `npm.cmd test`. The expected result is 120 tests passed.
7. Only if the full suite passes, run `npm.cmd start`.
8. Refresh Chrome at `http://127.0.0.1:8787/` with `Ctrl+F5` and sign in with the existing account.
9. Confirm the left character profile shows Weapon, Helmet, Armor and Boots beneath the stats. Use **Manage** to open Ashen Camp.
10. Confirm the four adventure tabs appear above the battlefield and remain visible while scrolling.
11. When defeated, confirm **Recover now · Free** appears directly below the battle. It restores 50% maximum Health and Mana at no Gold cost. After using it, the battle result should say **You have recovered**.
12. Confirm the Ashen Camp tab still offers the same emergency recovery and the existing paid partial HP/MP services.

## Critical database warning

- v0.8.2 is a presentation-only patch. Schema 7 remains current; no migration is run.
- Do **not** run `npm.cmd run db:init`, `db:init`, delete the database, or replace `game/data/ashen-local.sqlite`.
- The patch contains no database, credentials, `.env`, secrets or `node_modules`.
- If your current installed version is not v0.8.1/schema 7, stop and ask before applying this overlay.
