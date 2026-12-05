# Stage 06.11 - Full-Body Mob Appearance Pass

## Release candidate
- Application version: 0.6.11
- Source baseline: user-supplied `Ashen_Realms_SOURCE_0610(2).zip` (0.6.10)
- Database schema: 4 (unchanged)
- Scope: presentation and local artwork only

## Changes
- Added a full-body, transparent RGBA PNG for the Hollow Bandit and connected it to the active battlefield renderer.
- Added a full-body, transparent RGBA PNG for the Thorn Stalker and connected it to the active battlefield renderer.
- Retained the existing premium WebP fallbacks and legacy SVG scene files for safe fallback/rollback.
- Kept the existing premium creature-card artwork map; the new cutouts are used by the active battlefield scenes.
- Added responsive Thorn Stalker sizing so the wide creature silhouette remains contained on smaller screens.
- Preserved existing mob-specific idle, attack, counterattack, hit and defeat animation rules.
- Updated the local server's explicit same-origin PNG allowlist.

## Preserved systems
- No changes to authentication, account/session ownership, character creation, combat calculations, enemy stats/rewards, XP/Gold, character progression, camp recovery or existing saved state.
- No database migration; schema remains 4.
- No `db:init`; no database file is included in the patch.
- Existing Assassin pose-based animation and return-to-idle behavior remain unchanged.

## Verification
- Full automated suite: 84 passed, 0 failed on Node.js 22.16.0.
- `node --check public/app.js`: passed.
- `node --check src/server.mjs`: passed.
- Transparent asset checks: both mob cutouts are RGBA PNGs with alpha transparency.
- Isolated HTTP asset smoke and final package audit are the remaining build checks before user installation.
- Windows Chrome visual acceptance remains required after installation.

## Installation gate
Use `docs/STAGE06_11_INSTALL.md`. Stop the local server before applying the overlay. Preserve `game/data/`; do not run `db:init`. Do not commit, push, or deploy until the user approves the Windows browser review.

### Final build checks
- Isolated HTTP smoke: 8/8 checks passed (page, client JS, CSS, both new transparent PNGs, both retained WebP fallbacks and schema-4 health endpoint). Both new PNG routes returned HTTP 200 with `image/png`.
- CSS parse: 418 top-level rules, 0 parse errors.
- HTML parse: passed.
- No Windows Chrome visual acceptance is claimed yet; the user's local browser review remains pending.
