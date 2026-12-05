# Stage 07.2 — v0.7.2 placeholder-enabled build checkpoint

**Status:** installable local-development patch. This is not a premium-art release.

- Baseline: v0.7.1 / schema 5. New build: v0.7.2 / schema 6.
- The original Forsaken Path, its cleared state and repeatable starter hunts remain separate and preserved.
- Added 25 unique new enemies across five map areas, with four standard enemies and one guardian per area. First four can be challenged in any order; guardian requires those four victories; next area requires all five victories.
- Added schema 6 migration 006 with transactional encounter-table rebuild and separate `area_id` provenance. Existing characters, starter route/hunt records, active battles, receipts and foreign keys are preserved in migration tests.
- Expanded combat is enabled by the local server. The `createCombat` factory remains disabled by default for isolated tests; server opts in explicitly.
- Added 25 distinct creature SVG silhouette placeholders and five distinct area environment SVG placeholders. Both map cards and battlefield actors use the same creature placeholder. UI says TEMPORARY ART / PREMIUM ARTWORK PENDING. Existing starter premium artwork is unchanged.
- Main campaign continues beyond area 05. Trial Tower is optional side content, proposed to become eligible after area 03; it is not playable in this build and does not gate main progression.
- Full automated suite: 99/99 passing. Syntax checks and SVG rasterization checks passed.
- Still pending: Windows Chrome walkthrough, six-class encounter balance, premium artwork replacement, enemy-specific special animations, inventory/equipment/loot/crafting and playable Trial Tower.

Installation: back up `game/data` with server stopped, overlay the patch on the repository root, run `npm.cmd test`, then `npm.cmd start` only if tests pass. Startup automatically applies migration 006. **Never run `db:init`.** See `docs/STAGE07_2_INSTALL.md`.
