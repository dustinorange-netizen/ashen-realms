# Ashen Realms v0.8.5 — Installation

This is an **overlay patch** for the installed Ashen Realms v0.8.4 / schema 9 project. It contains Stage 08.5 source changes and documentation only; it does not contain your save or database.

## Before installing

1. Stop the running game server in PowerShell with `Ctrl+C`.
2. Back up the entire existing `game/data/` folder while the server is stopped.
3. Keep the existing repository and `game/data/ashen-local.sqlite`. Do not delete or replace them.

## Install

1. Extract `Ashen_Realms_STAGE08_5_v0.8.5_PATCH.zip` into the existing repository root — the folder that contains `game/`.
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

On the first normal server startup, migration `010_accessories_buyback.sql` automatically upgrades schema 9 to schema 10. It preserves existing characters, inventory, equipped items, encounter history, accounts, sessions and request receipts while adding Ring/Necklace slot support and Camp Buyback records.

**Do not run `npm.cmd run db:init`. Do not delete, rename, overwrite or replace `game/data/ashen-local.sqlite`.**

## What to verify

- The left profile and Ashen Camp show six slots: Weapon, Helmet, Armor, Boots, Ring and Necklace.
- The General Store offers the Common Silver Ring and Amber Focus Pendant.
- Equipping either accessory changes the correct server-calculated character stats.
- Selling an equipped item removes its bonuses and credits Gold once.
- Sold gear appears in Camp Buyback at a substantial markup and can be repurchased, returning to the pack unequipped.
- Gear rarity colors are consistent across equipped items, inventory and shop cards.
- The Introduction shows original creature artwork for all five Forsaken Path enemies.
- The Trial Tower map marker sits over the illustrated tower, with its label and click target aligned.
- Combat actions still preserve the page and scroll position; HP/MP, stat help and the separate Repeatable Hunts board remain intact.

The Players Online counter, shared weekly World Boss, damage rankings, Diamonds and Sidekick/Pet system are future hosted-multiplayer work and are not represented as live features in this local build.

If any test fails, do not start the server. Keep the backup untouched and send the complete PowerShell output.
