# Stage 06 — Animated Encounter Foundation (v0.6.0)

## Purpose
Advance Ashen Realms from a cinematic but mostly static battlefield into a responsive animated encounter presentation. This is an original visual direction; it does not reproduce the supplied reference game's artwork or interface.

## Visual and animation work
- Added an original 4×4 transparent frame sheet for Dusahri's Assassin path. The rows provide idle, movement, dual-dagger attack and hit/recovery frames.
- Added isolated transparent battlefield artwork for all six player classes and the five existing enemy types.
- Added original animated full-body SVG scene artwork for the Ash Wolf and Grave Warden.
- Added SVG-layer idle motion to the remaining hero and creature cutouts (breathing, head/limb movement, eye/rune glow).
- Added a client-side combat beat renderer that reads the existing server-returned encounter events and plays attack, class ability, enemy retaliation, damage, victory, defeat and flee presentation.
- Added class-specific visual ability effects for Shieldbreaker, Arcane Bolt, Piercing Shot, Shadow Strike, Soul Drain and Radiant Smite.
- Added floating damage values, critical-hit emphasis, action banners, atmospheric fog, drifting embers, stage glow and elite Grave Warden treatment.
- Added mobile sizing and reduced-motion support.

## Preserved systems and safety
- No database migration; schema remains 4.
- No changes to authentication, account ownership, character identity, combat calculations, ability rules, XP, gold, leveling, health or mana persistence.
- No `db:init` command is required.
- Existing local SQLite database must remain untouched.
- All new artwork is served from an explicit same-origin asset allowlist. No external image hosts or remote scripts are introduced.
- No credentials, database files, environment secrets, Git metadata or dependencies are included in the patch.

## Animation scope note
- Dusahri's Assassin path uses a frame-based 4×4 sprite sheet.
- The other five classes and the remaining enemies use layered SVG motion and CSS action choreography in this foundation. They are animated, but they are not yet full skeletal/rigged animation systems.
- Grave Warden has an elite visual treatment, but a dedicated multi-phase boss encounter and boss mechanics are future gameplay work.

## Verification
- Baseline Stage 05.1 source: 54/54 tests passed on Node.js 22.16.0 before Stage 06 changes.
- Stage 06 automated and HTTP verification: pending final build run.
- Windows installation and browser review remain pending.
- No Git commit/push or cloud deployment is included.

## Next visual work
1. Review the new animation pacing and scene layout on the Windows browser.
2. Expand frame-based sprite animation to the other five classes and all creature families.
3. Add dedicated boss animation sets, multi-phase boss behavior and unique boss arenas.
4. Add exploration navigation and further RPG systems without disturbing existing progression.

### Build verification result (2026-12-02)
- Automated tests: 57 passed, 0 failed on Node.js 22.16.0.
- `node --check` passed for the browser app and server modules.
- CSS parser: 239 rules, no syntax errors; 23 SVG files parsed as valid XML.
- Local HTTP smoke passed for health, registration, login, roster, character creation, combat overview, encounter start and combat action.
- New artwork HTTP smoke: 12/12 assets served with expected PNG/SVG MIME types.
- Windows installation and manual browser review are still pending. No commit, push or deployment.
