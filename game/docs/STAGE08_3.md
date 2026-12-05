# Stage 08.3 — Adventure viewport, sequential encounters, equipment math and Trial Tower

**Build:** Ashen Realms v0.8.3  
**Base:** v0.8.2 / database schema 7  
**Database after normal startup:** schema 8  
**Status:** Development patch complete; Windows acceptance on the user's saved game is pending.

## User-approved direction

- The World Map is the primary expanded-adventure navigation.
- The original Forsaken Path remains a separate completed introduction/replay section.
- Each expanded area contains five distinct enemies, fought in sequence. The guardian is fifth.
- The Trial Tower is an optional bonus mission, not endgame and not the final destination of the world map.
- Ashen Camp sells only basic generic gear.
- Exactly four equipment slots exist: weapon, helmet, armor, boots. Wings and auras remain future cosmetic ideas, not equipment slots.
- The Trial Tower is the intended source of better equipment.

## Adventure viewport

The navigation tabs remain above one shared adventure viewport.

1. Clicking **World Map** displays the illustrated map in the shared viewport.
2. Selecting a map location replaces the map with that area's five-enemy board.
3. Selecting the next available enemy replaces the board with the battlefield.
4. After victory, the selected area's board returns with updated progress.
5. After defeat, the battlefield shows the existing free emergency recovery action; after recovery, the selected board returns.
6. The map's Tower marker opens the Tower board. The main campaign continues independently.
7. The World Map tab returns to the map overview. No map or roster is appended beneath a separate fight panel.

The active encounter disables tab switching until the encounter ends. This prevents an in-progress battle from being abandoned by changing sections.

## Sequential area progression

- Only the first undefeated enemy in an unlocked area can be started.
- A victory clears that enemy and unlocks the next.
- The fifth entry is the area guardian and unlocks only after the four standard enemies are cleared.
- Cleared enemies remain replayable for XP and Gold; replays do not advance story progress.
- The next area unlocks after the preceding guardian is defeated.
- All checks are server-authoritative. Client buttons are not the security boundary.
- Historical victories are preserved. If an older save contains a later-enemy victory from the previous free-order rules, it remains cleared; the first earlier undefeated enemy becomes the next required encounter. No progress is erased.

## Character stats and equipment

The left profile now shows the actual stat calculation:
- Strength, Dexterity, Intelligence and Vitality: **Base + Gear = Total**
- Maximum Health and Mana: base maximum plus the equipment-derived increase.
- Weapon Power and Defense are shown as explicit equipment contributions.
- Each occupied slot has an **Unequip** action in the left loadout and in Ashen Camp.
- Unequipping returns the item to inventory. It is not destroyed or sold.
- If removing Vitality or Intelligence lowers the maximum Health or Mana, current resources are clamped to the new maximum. No free healing is granted.
- Server checks reject unequipping during an active encounter and reject foreign character/invalid slot requests.

## Trial Tower — Chapter I: The Lower Ascents

**Unlock:** after the first three expanded Ashen Wilds areas are secured.  
**Role:** optional side content. It is not required to finish or unlock the main campaign.  
**Initial chapter:** ten sequential floors. More floors/chapters can be added later.

| Floor | Enemy | Role | Reward |
|---:|---|---|---|
| 1 | Ashbound Acolyte | Standard | XP and Gold |
| 2 | Rift Hound | Standard | XP and Gold |
| 3 | Ironroot Sentinel | Standard | Ashglass Edge — Uncommon weapon |
| 4 | Ember Hexer | Standard | XP and Gold |
| 5 | The Gilded Executioner | Elite | Gilded Visor — Rare helmet |
| 6 | Voidfang Stalker | Standard | XP and Gold |
| 7 | Soulbound Duelist | Standard | Wardenplate — Rare armor |
| 8 | Ashen Warlock | Standard | XP and Gold |
| 9 | Graveglass Juggernaut | Standard | XP and Gold |
| 10 | The Ascendant Warden | Boss | Ascendant Striders — Epic boots |

- Only the next uncleared floor is newly available; previously cleared floors can be replayed.
- The Tower has its own enemy IDs and server-validated floor provenance.
- Milestone gear is guaranteed on first victory at floors 3, 5, 7 and 10. Replays do not duplicate the same reward.
- Tower gear is stored in the existing inventory and uses the existing four equipment slots.
- All ten tower enemies use individually named temporary SVG assets, clearly marked as temporary. Premium artwork can replace those same paths later.
- Chapter I completion is not endgame. Future floors and the main world campaign remain open development.

## Database migration 008

- Rebuilds `combat_encounters` with an explicit, database-enforced mapping between each Trial Tower floor and its unique enemy ID.
- Adds nullable `tower_floor`; all old story, hunt and expanded-area encounters retain `NULL`.
- Recreates the active-encounter, character-time, route-victory, area-victory and tower-progress indexes.
- Preserves characters, levels, XP, Gold, Health, Mana, inventory items, equipped slots, all prior encounters, active encounters and idempotency receipts.
- Normal startup applies schema 7 → 8 automatically.
- **Never run `db:init`; never replace or delete `game/data/ashen-local.sqlite`.**

## Verification

- Reconstructed the original 0.6.10 source and layered the published 0.6.11, 0.6.12, 0.7.0, 0.7.1, 0.7.2, 0.8.1 and 0.8.2 patches before development.
- Reconstructed v0.8.2 baseline: 120/120 tests passed.
- v0.8.3 full suite: **127/127 passed**.
- Covered sequential area gates, guardian gate, tower unlock after three regions, all ten tower fights, floor-3/5/7/10 gear drops, replay/no duplicate drops, equipment stat math, unequip and resource clamping, active-fight protections, schema 7 → 8 preservation, and tower enemy provenance.
- Chromium offline fixture using the actual app JavaScript and stylesheet with mocked API data verified World Map → Area Board → Battlefield replacement, Tower board, character stat breakdown, all four equipped slots and unequip controls.
- Desktop and 390px mobile layouts checked; no horizontal overflow on mobile.
- This is an isolated Chromium fixture, not live Windows Chrome acceptance against the user's database. User acceptance remains pending.

## Next planned work

1. Dustin installs v0.8.3 and verifies his real Dusahri save.
2. Playtest Tower floor difficulty and rewards against all six classes; tune before extending.
3. Expand Tower Chapter II and add more unique enemies as needed.
4. Add main-world regions beyond the Ashen Wilds; the Tower must not become the end of the map.
5. Add quests, drops/crafting and premium creature/environment art as generation becomes available.
