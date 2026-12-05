# Stage 05.1 — Cinematic Battlefield (2026-12-02)

## Purpose
Incrementally move Ashen Realms from a portrait-card presentation toward a cinematic fantasy RPG interface, while preserving the verified Stage 04 game systems and Dusahri's saved progress.

## Visual changes
- Added original high-detail Ashen Wilds environment artwork as a local WebP asset.
- Replaced the first-pass geometric SVG landscape in the page header with the new environment art.
- Reworked each character card into a profile panel and a dedicated battlefield/combat area.
- Added a scenic battle viewport with hero and enemy illustrations, encounter status, enemy health, and a separate battle log.
- Added CSS-only idle movement, atmospheric mist drift, and hit feedback. These are presentation effects, not skeletal/frame-based character animations.
- Improved responsive layouts for desktop, tablet and mobile.

## Preserved systems and safety
- No database migration; database schema remains 4.
- No changes to authentication, account ownership, character identity, combat calculations, ability rules, XP, gold, leveling, health or mana persistence.
- No `db:init` command is required.
- Existing local SQLite database must remain untouched.
- New WebP art is served through an explicit same-origin asset allowlist; private paths remain unavailable.
- No credentials, database files, environment secrets, Git metadata or dependencies are included in the patch.

## Verification
- Automated tests: 54 passed, 0 failed on Node.js 22.16.0.
- Local HTTP smoke: health endpoint returned ready; new WebP environment asset returned HTTP 200 with `image/webp` content type.
- Windows installation and browser review of this 05.1 patch remain pending.
- No Git commit/push or cloud deployment is included.

## Remaining visual work
1. Replace first-pass class and enemy portrait illustrations with premium, individually art-directed character and creature assets.
2. Build real character animation states (idle, movement, attack, ability, damage, defeat) and matching enemy animation states.
3. Add boss-specific artwork, arena scenes, and encounter effects.
4. Build exploration/world navigation and further game systems without inventing unsupported controls in the UI.
5. Continue testing the visual layer against the existing authoritative combat API and saved progression.
