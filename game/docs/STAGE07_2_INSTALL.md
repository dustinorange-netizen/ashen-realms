# Stage 07.2 — Expanded Ashen Wilds (v0.7.2)

This is an installable local-development build that enables all 25 expanded-area encounters using clearly labelled temporary SVG creature and environment placeholders. Premium creature illustrations are not included yet and will replace these assets later without changing enemy IDs, combat records or progression rules.

## What this update adds

- Five new map areas, each with five distinct enemies (four standard encounters followed by one guardian).
- The original Forsaken Path starter adventure remains separate and preserved.
- The first four enemies in an area may be challenged in any order; the guardian unlocks after all four are defeated.
- An area unlocks after all five encounters in the previous area are won.
- Each victory is recorded per character; repeat cleared encounters for XP and Gold.
- Five temporary battlefield environment backdrops and 25 distinct creature placeholder SVGs.
- The same creature placeholder is used in the map roster card and battlefield actor. Each is labelled TEMPORARY ART / PREMIUM ARTWORK PENDING.
- Trial Tower remains optional side content. It is eligible after the first three expanded areas are cleared, but tower combat is not implemented. The main campaign continues beyond the five Ashen Wilds areas.

## Install on Windows

1. Stop the running game server with `Ctrl+C`.
2. Make a backup copy of the entire `game/data` folder while the server is stopped.
3. Extract this patch into the existing repository root (the folder containing `game`), allowing files to merge/overwrite.
4. Open PowerShell in the `game` folder.
5. Run `npm.cmd test`.
6. Only if the full suite passes, run `npm.cmd start`.
7. Refresh Chrome with `Ctrl+F5`, open the Ashen Wilds map, select Blackened Treeline and start an available creature encounter.

## Database safety

- Schema 5 is upgraded automatically to schema 6 on normal server startup.
- Migration 006 rebuilds the encounter table transactionally while preserving existing characters, starter route wins, hunts, active encounters, request receipts and foreign-key relationships.
- **Do not run `npm.cmd run db:init`.** Do not delete, replace or reset `game/data/ashen-local.sqlite`.
- Keep the backup until you have confirmed your characters and existing progress are present after startup.

## Known limitations

- All 25 new creature visuals and five expanded-area environments are temporary vector placeholders, not premium artwork.
- Combat numbers are provisional and have not been balanced across all six classes at the intended character levels.
- Enemy-specific bespoke attack animations, loot, inventory, equipment and crafting are not part of this update.
- Tower access is represented as an eligibility milestone only; tower combat and equipment rewards remain future work.
- Windows Chrome visual acceptance is pending. Automated tests do not replace the user's local browser review.
