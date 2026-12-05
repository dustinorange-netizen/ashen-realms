# Stage 08.4 — Premium world art, stable combat, stat help and Hunt Contracts

**Build:** Ashen Realms v0.8.4  
**Base:** v0.8.3 / database schema 8  
**Database after normal startup:** schema 9  
**Status:** Candidate patch; full automated tests and isolated local HTTP smoke checks pass. Browser visual review is pending because this build environment's Chrome policy blocks localhost navigation.

## Scope

Stage 08.4 combines the first premium expanded-world art batch with the combat viewport corrections Dustin requested, adds explanatory stat help and makes Repeatable Hunts distinct from the original Introduction.

## Premium art integrated

- 17 expanded-area creatures use premium transparent WebP cutouts, consistently in area cards and battle scenes.
- Three area environments use premium WebP scenes: Blackened Treeline, Drowned Hollow and Fallen Ruins.
- Eight expanded-area creatures remain on their unique local SVG placeholders: Vinebound Horror, Thornback Mantis, Briarheart Colossus, Barrow Wraith, Crypt Scarab, Bonebound Archer, Sepulcher Knight and Pale Castellan.
- Briars and Bone and Forgotten Barrow still use temporary environment art.
- Trial Tower creatures remain temporary and are not included in this batch.
- All assets are served from the local server allowlist. No external image URLs or remote runtime dependencies were added.
- All image paths retain local SVG fallbacks where a premium asset is used.

## Combat viewport and scrolling

- Combat actions no longer call `refreshCharacters()` or rebuild the entire roster. The latest character/profile data and combat panel are refreshed in place.
- The combat panel is built in a detached document fragment and swapped once, avoiding the blank intermediate frame.
- The previous `focusEncounterForCharacter()` scroll-to-battle behavior is removed. Each action captures and restores the user's current scroll position.
- The global scroll behavior is set to `auto`; combat refresh no longer forces smooth movement.
- The assassin pose renderer no longer appends per-turn cache-busting query strings to static pose images. This allows the browser to reuse cached image bytes while CSS motion restarts on the new pose element.
- During an active fight, HP/MP vitals and the four adventure tabs remain sticky at the top of the viewport. The tabs sit below the sticky vitals bar.
- The tab panel no longer replays a full-panel fade animation on every combat action. Actor-specific attack, hit, victory and defeat animations remain.

## Stat explanations

Each of the eight visible stats has an expandable `?` help control:
- Health — remaining hit points and defeat at zero.
- Mana — ability resource and ability cost.
- Strength — basic attack and class ability damage contributions.
- Dexterity — hit, critical, evasion and escape chances, plus Ranger/Assassin ability scaling.
- Intelligence — maximum Mana and Mage/Necromancer/Paladin ability scaling.
- Vitality — maximum Health and incoming damage reduction.
- Weapon Power — flat damage added to attacks and abilities.
- Defense — reduction to incoming enemy damage.

The help controls use native `details/summary`, work by mouse and keyboard, and do not add a new stat or change combat formulas.

## Map marker

The Tower of the Forsaken marker was moved to the right of its prior position so it no longer obscures the printed Tower name on the illustrated map. Tower unlock conditions and the map's main campaign route are unchanged.

## Separate Introduction and Repeatable Hunts

- Introduction remains the original five-node Forsaken Path story.
- Repeatable Hunts now uses a distinct Ashen Camp contract board with five optional targets from the expanded world: Briarhorn Stag, Drowned Revenant, Ironbound Marauder, Bramble Gnasher and Bonebound Archer.
- Each contract unlocks when its associated region is reached.
- Contracts can be replayed for their normal XP and Gold rewards.
- Contract victories do not clear map encounters, advance the introduction or unlock later areas.
- Active contract provenance is stored separately from story, area and Tower encounters.

## Database migration 009

Migration `009_hunt_contracts.sql` adds a `hunt_id` provenance field to `combat_encounters` and rebuilds the table with strict allowed contract/enemy pairs.

- Every existing encounter is copied without modification; historical rows receive `hunt_id=NULL`.
- Existing route, area and Tower provenance checks remain.
- Existing characters, levels, XP, Gold, HP/MP, equipment, inventory, Tower rewards, sessions and request receipts are not changed.
- Normal startup automatically applies schema 8 → 9.
- Never run `db:init`, delete or replace the existing database.

## Verification

- Full automated suite: see `STAGE08_4_TEST_RESULTS.txt`.
- Added Hunt Contract tests for region unlocks, repeatability and zero map-progress side effects.
- Added schema 8 → 9 migration test with existing character, gear, active encounter and receipt preservation.
- Added UI checks for scroll preservation, no full-roster refresh, sticky vitals, stat help, Tower marker placement, separate hunt roster and premium art mapping.
- Isolated local HTTP checks confirm schema 9, premium image responses and Hunt Contract start/flee/progress isolation. Chromium navigation to localhost was blocked by the build environment's administrator policy, so visual browser review remains pending. Windows Chrome acceptance remains pending.

## Next

1. Dustin installs the overlay after backing up `game/data/`.
2. Verify the attack/ability no-flash behavior, sticky HP/MP, tooltips and Tower map label in Windows Chrome.
3. Confirm the new premium creatures appear in both the area roster and battle scenes.
4. Continue the next premium art batch, especially remaining Briars and Bone, Forgotten Barrow and Trial Tower creatures.
5. Playtest contract difficulty and reward pacing across all six classes.
