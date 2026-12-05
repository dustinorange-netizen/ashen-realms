# Ashen Realms v0.8.6 — Installation

This is a presentation-only overlay for the installed **v0.8.5 / schema 10** project. It contains the eight remaining expanded-world creature images and the small source/test/documentation changes needed to serve them. It does not contain your save or database.

## Before installing

1. Stop the running game server in PowerShell with `Ctrl+C`.
2. Back up the entire existing `game/data/` folder while the server is stopped.
3. Keep the existing repository and `game/data/ashen-local.sqlite`. Do not delete or replace them.

## Install

1. Extract `Ashen_Realms_STAGE08_6_v0.8.6_PATCH.zip` into the existing repository root — the folder that contains `game/`.
2. Allow Windows to merge the `game/` folder and replace the listed source files.
3. Open PowerShell in the existing `game/` folder.
4. Run `npm.cmd test`.
5. Only if the complete suite passes, run `npm.cmd start`.
6. Refresh `http://127.0.0.1:8787/` in Chrome with `Ctrl+F5`.

## What to verify

- All 25 expanded-area monsters use premium art in their area cards and battle scenes.
- Specifically verify Vinebound Horror, Thornback Mantis, Briarheart Colossus, Barrow Wraith, Crypt Scarab, Bonebound Archer, Sepulcher Knight and The Pale Castellan.
- Confirm the creature framing remains consistent and the artwork is not cropped in the cards or battle viewport.
- Confirm the original five Introduction creatures and all game progress remain unchanged.

## Database protection

This stage makes **no database change**. Do not run `npm.cmd run db:init`. Do not delete, rename, overwrite or replace `game/data/ashen-local.sqlite`.

The two remaining premium environments and all ten Trial Tower creature illustrations are not part of this patch; they remain the next art batch.
