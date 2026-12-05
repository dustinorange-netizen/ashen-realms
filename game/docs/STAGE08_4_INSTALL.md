# Ashen Realms v0.8.4 — Installation

This is an **overlay patch** for the installed Ashen Realms v0.8.3 / schema 8 project. It contains the Stage 08.4 source changes and local premium artwork. It does not contain your save or database.

## Before installing

1. Stop the running game server in PowerShell with `Ctrl+C`.
2. Back up the entire existing `game/data/` folder while the server is stopped.
3. Keep the existing repository and `game/data/ashen-local.sqlite`. Do not delete or replace them.

## Install

1. Extract `Ashen_Realms_STAGE08_4_v0.8.4_PATCH.zip` into the existing repository root — the folder that contains `game/`.
2. Allow Windows to merge the `game/` folder and replace the listed source files.
3. Open PowerShell in the existing `game/` folder.
4. Run the tests:

```powershell
npm.cmd test
```

5. Only if the complete suite passes, start the game:

```powershell
npm.cmd start
```

6. Open or refresh `http://127.0.0.1:8787/` with `Ctrl+F5`.

## Database migration

On the first normal server startup, migration `009_hunt_contracts.sql` automatically upgrades schema 8 to schema 9. It adds Hunt Contract provenance and preserves existing characters, inventory, equipped gear, Tower rewards, active/completed encounters and request receipts.

**Do not run `npm.cmd run db:init`. Do not delete, rename, overwrite or replace `game/data/ashen-local.sqlite`.**

## What to verify

- Attack and class ability no longer flash/rebuild the whole page or jump the scroll position.
- HP/MP and the adventure tabs remain visible while fighting.
- Every stat has a working `?` explanation.
- The Tower map marker no longer covers its name.
- Premium expanded-world creatures display in both map-area cards and battles.
- Introduction and Repeatable Hunts show different content.
- Hunt Contract victories award normal XP/Gold but do not clear map encounters or advance the story.

If any test fails, do not start the game. Send the complete PowerShell test output and keep the backup untouched.
