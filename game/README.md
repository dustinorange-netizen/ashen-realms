# Ashen Realms — v0.9.5-skills.19 (Stage 09.5e.19 rotating contracts)

Ashen Realms is an original browser RPG in local development, designed for desktop and mobile. The current build remains a **single-player local prototype** with server-authoritative combat, progression and equipment; it is not yet a public MMO.

## v0.8.7 changes

- Adds six premium transparent WebP equipment illustrations: weapon, helmet, armor, boots, ring and necklace.
- Uses the same slot artwork for every class; class differences remain in base stats, stat growth and combat abilities.
- Displays the artwork in the left equipped-gear profile, Ashen Camp loadout, General Store, inventory and Camp Buyback.
- Extends the existing Common, Uncommon, Rare, Epic, Legendary and Mythic rarity colors to matching image frames and glow.
- Presentation-only; no gameplay, economy or database changes.

## v0.8.6 changes

- Adds premium transparent WebP artwork for the eight remaining expanded-world creatures: Vinebound Horror, Thornback Mantis, Briarheart Colossus, Barrow Wraith, Crypt Scarab, Bonebound Archer, Sepulcher Knight and the Pale Castellan.
- The same creature art is used in both encounter cards and battle scenes through the shared art map.

## Existing game foundation

The Ashen Wilds contain five expanded regions with 25 unique encounters. The original five-fight Forsaken Path remains the Introduction. Repeatable Hunts is a separate five-contract board. The optional ten-floor Trial Tower Chapter I is playable after the first three expanded areas; it is bonus content, not the end of the campaign. The main world continues beyond the Ashen Wilds.

The game has six classes and six equipment slots. The General Store sells modest generic starter gear; stronger equipment is earned through adventure and Trial Tower rewards. Selling equipped gear removes its bonuses, credits Gold and stores the item in Camp Buyback at a substantial repurchase markup.

## Remaining premium artwork

The Briars and Bone and Forgotten Barrow environments and all ten Trial Tower creatures still use their labelled local placeholders. Players Online, the shared weekly World Boss, rankings, Diamonds and Sidekick/Pet rewards remain future hosted-multiplayer work; they are not live local features.

## Run locally on Windows PowerShell

From the repository's `game` directory:

```powershell
npm.cmd test
npm.cmd start
```

Open http://127.0.0.1:8787/. Stop the local server with Ctrl+C. Local data is stored under `data/` and is excluded from packages.

## Database and preservation

- Current database schema: **20**.
- Normal startup applies pending migrations automatically. Migration 020 expands daily quest claim IDs and copies all existing claims transactionally.
- Back up the entire `game/data/` folder with the server stopped before installing this update.
- **Never run `npm.cmd run db:init` on an existing save. Do not delete or replace `game/data/ashen-local.sqlite`.**
- Never include local database files, credentials, `.env` files, secrets or `node_modules` in release packages.

See `docs/STAGE08_7.md`, `docs/STAGE08_7_INSTALL.md` and `docs/GAME_VISION.md` for implementation and roadmap details.


See docs/STAGE08_8.md for the latest v0.8.8 update.

## Current release — v0.9.5-skills.19

See `docs/STAGE09_5E19_INSTALL.txt` and `docs/CHAT_HANDOFF.md` for current features, progression rules, QA and transfer notes. Earlier sections describe historical releases.

## Current developer checkpoint — 0.9.5-map.61
Stage 09.8N reduces enhancement prices above +3 and verifies combined enhancement/star/gem transfers. The five Stage 09.8L Tower titles and improved 09.8M hunt economy remain intact. Schema 46. See `docs/STAGE09_8N_ENHANCEMENT_AFFORDABILITY_REPORT.md`. This full source checkpoint is not an installer; existing saves must not be initialized or replaced.



## 2026-12-08 — Stage 09.8P: Early/mid-game economy (map.62 / schema 46)
- Early scaled hunt XP up to +80%, gold up to +65% above 8N; ramp 6–20, plateau 20–30, fade by 60; native/late rewards and combat unchanged. Camp recovery price proportional to actual amount, half-price full chunk through level20 then taper to normal by60. No migration, all 620 art assets and five Tower titles preserved.
- Matched fresh-character 1,050 fights / 1,026 wins; frugal 100 fights each reached level29–34 vs22–24, gold35,404 vs23,089, camp restore6,052 vs11,262. Five cleared Frostveil; two won Glacier encounters. Restore-heavy 75 each reached level20–23 vs15–18, camp restore21,482 vs31,367. Same policies/seeds, diverging decisions, bounded early sample only.
- Regression 537/538 initial across124 files, one stale static recovery assertion corrected; full affected file retest4/4, 538 unique tests passed across initial and retest. No full uninterrupted rerun claimed. New economy tests2/2, prior focused37/37. No saves packaged or modified.
- NEXT: extended natural progression and class-specific hunt difficulties; then final release audit and save-safe Windows installer. No install yet. Gatekeeper alone reveals Region03; optional Demon Trials, stars, advancement and Tower never block main campaign. All prior backlog retained.

## 2026-12-08 — Stage 09.8T: Windows playtest updater (map.62 / schema 46)
- Future expansion direction explicitly requested: expand beyond the existing level-100 cap in a future world, with another class advancement at level 110. Keep that advancement optional, preserve earlier class progression, and design future levels, skills, equipment, XP curve and encounter balance together. New cap, class names, requirements and rewards are not yet established. No cap or class changes in this playtest.
- Package uses the exact audited 09.8P runtime and migrations, with current 09.8S audit/handoff and 09.8T install instructions. Node.js staging updater with Windows CMD wrappers; existing game folder is explicit, default Development/ashen-realms/game. Requires Node >=22.13, stopped game, supported existing version and schema20–46, no save sidecars. Checks package SHA256 manifest, snapshots original, stages copy, verifies all data bytes, tests migration and integrity on a separate disposable save copy. Full original directory renamed to private sibling backup before staged activation; automatic restore on activation failure, manual rollback instructions retain post-update progress separately. Does not launch or initialize database. Actual live save migration deferred until normal startup.
- Prior 538/538 regression, 27 migration fixtures and 624 HTTP assets from 8S retained; no gameplay changes. Windows execution and actual installed path/version/save remain unverified. Never delete or share private backups. Preserve optional Demon Trials/class advancement/equipment stars; Gatekeeper alone reveals Region03. All earlier backlog retained.

See the release START_HERE.txt for installation.

- Installer engine test result: 11/11 disposable Linux Node 22.16 checks passed (schema20 preflight/install, schema46 install, normal migration and manual rollback retaining post-update copy, busy-port/version/missing-save/sidecar/schema/tampered-payload refusal, and injected activation rename failure with successful automatic restore). All 819 runtime/test/public/migration files byte-identical to audited source; no new runtime regression claimed. CMD wrappers reviewed, not executed on Windows. User may run CHECK_UPDATE first; proceed to installation only after preflight passes. No player database shipped.
