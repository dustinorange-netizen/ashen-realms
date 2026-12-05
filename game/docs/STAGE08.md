# Stage 08.0 — Ashen Camp General Store & Four-Slot Equipment

## User-approved equipment direction

The Ashen Camp has a General Store selling basic generic equipment. The game has exactly four active equipment slots:

1. Weapon
2. Helmet
3. Armor
4. Boots

Wings and auras are not current equipment slots. They may be considered later as cosmetic unlocks. Do not add rings, necklaces, gloves or accessory slots without Dustin's approval.

The General Store only sells modest Common baseline gear. The Trial Tower is the intended source of better, higher-rarity equipment. The Tower remains optional bonus content and is not the end of the world map or the main campaign. Tower combat and rewards are not implemented in this stage.

## Initial General Store stock (prices provisional)

| Item | Slot | Price | Bonus |
|---|---|---:|---|
| Camp-Issued Iron Weapon | Weapon | 75 Gold | +2 Weapon Power |
| Scout’s Reinforced Helm | Helmet | 45 Gold | +1 Vitality (+10 maximum Health) |
| Wayfarer’s Padded Armor | Armor | 85 Gold | +2 Defense |
| Pathrunner Boots | Boots | 55 Gold | +1 Dexterity |

The full set costs 260 Gold. Prices and bonuses are first-pass tuning values and need user Windows playtesting / six-class balance review. Generic gear is useful but deliberately below future Trial Tower rewards.

## Gameplay behavior

- Players can inspect, purchase and equip items at the Ashen Camp when no encounter is active.
- Purchased items enter the character's pack; purchase does not auto-equip.
- Each character has one equipped item per slot. Equipping a new item replaces the current item in that slot; the old item remains in the pack.
- Buying the same General Store item twice is blocked.
- Store purchase deducts server-calculated Gold; the client cannot set price or bonuses.
- Weapon Power adds flat damage to basic attacks and class abilities.
- Defense reduces incoming enemy damage, to a minimum of 1.
- Vitality and Dexterity bonuses flow through existing server-side character stat calculations.
- Buy/equip operations are account-owned, idempotent and blocked during active encounters.
- Current map enemies continue to award their configured XP and Gold. This stage adds no ordinary-enemy equipment drops.
- Inventory and equipped items persist per character.

## Data model

Migration 007 adds:
- `character_items`: item instances, source, rarity and a snapshot of server-defined bonuses.
- `character_equipment`: exactly one item instance per character/slot, with database triggers enforcing owner and slot matching.
- `equipment_request_receipts`: idempotent buy/equip requests.

The equipment catalog supports `common`, `uncommon`, `rare`, `epic` and `legendary` rarities and sources including `camp_store` and `trial_tower`. Only the four Common store items are available in this stage. The future tower reward system must create item instances server-side; no client-supplied stats are trusted.

## Preservation and safety

- Automatic forward migration from schema 6 to schema 7 on normal startup.
- Existing accounts, credentials, sessions, characters, levels, XP, Gold, HP/MP, encounters, route progress and old receipts are preserved.
- Do not run `db:init`; do not delete or replace `game/data/ashen-local.sqlite`.
- Back up the entire `game/data/` directory with the server stopped before installing.
- No new dependencies, remote assets, cloud services or deployment.

## Verification

Automated tests cover schema-6 migration preservation, four-slot catalog restrictions, server-owned prices and bonuses, duplicate purchase prevention, insufficient Gold, account isolation, idempotency, active-encounter restrictions, equipment stat display, weapon damage, armor mitigation, and UI presence/responsive styling.

Windows Chrome acceptance remains required after Dustin installs the patch. The installed user's database has not been opened or modified by this development work.


## Stage 08.1 — Adventure Hub and battle-first layout

- The active or just-completed encounter is rendered immediately after the character heading and HP/MP bars, before all navigation and enemy lists.
- Starting a fight or taking a combat action refreshes the server-owned state and scrolls the page to the active battle panel, so the player does not have to hunt for the battlefield below the map.
- Adventure navigation is divided into four tabs: **World Map**, **Introduction**, **Repeatable Hunts**, and **Ashen Camp**.
- The original five-node Forsaken Path is isolated in the Introduction tab. It remains replayable after completion but is no longer displayed beside the expanded map.
- The World Map tab is locked until all five introductory encounters are cleared. After that, it becomes the default main-adventure tab.
- Repeatable starter hunts remain available in their own tab and never unlock story areas.
- Ashen Camp contains partial recovery, the General Store, the four equipment slots and the character's pack.
- Store purchase and equipment changes are disabled during an active encounter in the UI and remain rejected by the server.
- Responsive tabs use a two-column layout on narrower screens.
- No new database migration is added in Stage 08.1; schema 7 remains current.

## Stage 08.2 — Accessibility correction

- The four adventure tabs now appear above the battlefield in a sticky navigation bar. The selected tab's longer content follows the fight panel, keeping navigation visible without burying combat.
- The left character profile displays the equipped Weapon, Helmet, Armor and Boots below the character stats, with a Manage shortcut to Ashen Camp.
- A defeat screen with zero Health now offers the existing free emergency recovery directly below the battlefield. It restores 50% maximum Health and Mana at no Gold cost, using the unchanged server endpoint.
- After recovery, the encounter result displays a recovered state and the hero returns to idle. The Camp recovery action remains available.
- Selected tab state persists across combat refreshes. Mobile layout keeps the tabs and loadout in two-column grids.
- No migration or gameplay/economy changes. Schema 7 remains current.
