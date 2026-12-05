# Stage 06.1 — Character Visibility Hotfix (v0.6.1)

## Reason for the hotfix
Windows browser review of Stage 06 v0.6.0 showed that Dusahri's profile still displayed the original generic assassin silhouette and the battlefield did not visibly render her player character. The Ash Wolf also appeared in the simpler vector-art style.

## Fixes
- Replaced Dusahri's old class-placeholder portrait in both the roster card and class preview with a high-detail character portrait.
- Replaced the CSS background-position sprite-sheet `div` in the battlefield with a normal same-origin `<img>` element. This removes the fragile background-sprite rendering path that failed in the user's browser review.
- Split the 4×4 Assassin sheet into four transparent APNG sequences: idle, run, attack and hurt/recovery. Attack and hurt play once; idle and run loop.
- Added a static PNG fallback and honors `prefers-reduced-motion` for the Assassin battle actor.
- Kept all animation and portrait assets locally hosted and explicitly allowlisted by the local server.

## Preserved systems
- Presentation-only patch. No migration and no database initialization.
- SQLite schema remains 4. Existing account, Dusahri identity, XP, gold, level, health, mana, combat and encounter records are untouched.
- No changes to server-authoritative combat, damage, abilities, turn rules, rewards, or progression.
- No cloud deployment, Git commit or push.

## Verification
- The original Stage 06 baseline and all 57 tests are retained; the updated test suite verifies the APNG animation chunks, portrait route, image-backed actor path, reduced-motion fallback, and absence of a new migration.
- Local HTTP smoke and Windows browser review are required after installation.
- Do not run `db:init`.
