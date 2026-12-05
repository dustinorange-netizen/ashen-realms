# Ashen Realms v0.8.7 — Installation

This is a **presentation-only overlay** for the installed **v0.8.6 / schema 10** project. It adds six universal premium equipment illustrations and updates the equipment UI to display them. It does not contain your save or database.

## Before installing

1. Stop the running game server in PowerShell with `Ctrl+C`.
2. Back up the entire existing `game/data/` folder while the server is stopped.
3. Keep the existing repository and `game/data/ashen-local.sqlite`. Do not delete or replace them.

## Install

1. Extract `Ashen_Realms_STAGE08_7_v0.8.7_PATCH.zip` into the existing repository root — the folder that contains `game/`.
2. Allow the `game/` folder to merge and replace the listed source files.
3. Open PowerShell in the existing `game/` folder.
4. Run `npm.cmd test`. The full suite should report **146 passed, 0 failed**.
5. Only if the complete suite passes, run `npm.cmd start`.
6. Refresh `http://127.0.0.1:8787/` in Chrome with `Ctrl+F5`.

## What to verify

- The left character profile shows premium art in all six equipment slots.
- Ashen Camp uses the same slot art in equipped gear, General Store, inventory and Buyback.
- Common, Uncommon, Rare, Epic, Legendary and Mythic items retain their matching rarity-colored frames and glow.
- The exact same slot art is used for all six classes; class stats and combat abilities remain class-specific.
- Existing equipment names, bonuses, Gold, inventory, equipped items and Camp Buyback still appear as before.

## Database protection

- No migration is added; schema remains **10**.
- Do **not** run `npm.cmd run db:init`. Do not delete, rename, overwrite or replace `game/data/ashen-local.sqlite`.
- The patch excludes `game/data/`, SQLite databases, credentials, `.env`, secrets and `node_modules`.

## Remaining artwork

The Briars and Bone and Forgotten Barrow environments, and all ten Trial Tower creatures, are not part of this patch. They remain on their labelled placeholders for the next premium-art batch.
