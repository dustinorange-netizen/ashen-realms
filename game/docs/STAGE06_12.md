# Stage 06.12 — Creature Selection Card Art Consistency

## Release candidate
- Application version: 0.6.12
- Baseline: user-reviewed local Stage 06.11 / v0.6.11
- Database schema: 4 (unchanged)
- Scope: presentation-only card artwork routing and regression coverage

## Browser review finding
Dustin's Windows Chrome screenshot confirmed that the full-body Thorn Stalker battlefield artwork is visible. It also showed that the Hollow Bandit and Thorn Stalker cards in “Choose a creature to challenge” still used their older cropped premium WebP images. This made the encounter selection row inconsistent with the battlefield art.

## Changes
- Hollow Bandit card now uses `mob-hollow-bandit-realistic.png`, the same full-body transparent asset as its battlefield actor.
- Thorn Stalker card now uses `mob-thorn-stalker-realistic.png`, the same full-body transparent asset as its battlefield actor.
- Ash Wolf, Mire Slime and Grave Warden keep their already-approved card art.
- Existing premium WebPs remain local load fallbacks.
- Card artwork remains contained and bottom-aligned within the shared image viewport; card text and encounter buttons are unchanged.

## Preserved systems
No changes to enemy IDs/names/levels/rewards/descriptions, encounter start behavior, combat calculations, enemy attacks/effects, Assassin animations, authentication, character progression, camp recovery, SQLite data or schema. No migration. Do not run `db:init`.

## Verification
- Full `npm test`: **86 passed, 0 failed** on Node.js 22.16.0.
- `node --check public/app.js` and `node --check src/server.mjs`: passed.
- HTML parse and CSS structural validation: passed.
- Focused regression checks verify that the two cards resolve to the full-body PNGs, retain local fallbacks, and preserve all five enemy mappings and schema 4.
- Fresh overlay verification from the exact 0.6.10 source plus 06.11 and 06.12 patches: 86/86 passed; no SQLite files were extracted.
- Windows Chrome visual acceptance of the updated card row remains pending.

## Next milestone
After Stage 06.12 is installed and visually accepted, proceed to a documented **World & Region Progression Design** stage. Define the world/region unlock structure and story/quest flow before adding new progression code. Inventory/equipment/loot remain separate subsequent gameplay stages.
