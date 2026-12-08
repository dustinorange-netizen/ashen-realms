# Stage 09.6K — Equipment progression audit & Trial Tower reward design

**Date:** 2026-12-06 | **Baseline:** Stage 09.6J.1 / 0.9.5-map.15 / schema 30 | **Scope:** read-only audit; proposed tuning only. No gameplay patch, save migration, player data, or changes to the current equipment catalog. No install required.

## Evidence and scope
The audit imported the actual server exports from `src/equipment.mjs`, `src/tower.mjs`, and `src/frontier.mjs`, and inspected all three item-grant paths, character/combat/skill/consumable/ascension formulas, and current constraints. All 184 game-file entries in the Stage 09.6J.1 cumulative ZIP matched the reconstructed baseline byte-for-byte. Catalog coverage: 6 Camp + 10 Tower + 6 Frontier = 22 equipment definitions. Relics, titles and companion bonuses are separate loadout systems, not equipment slots. No player save opened; the reproduced defect below uses a synthetic in-memory fixture. This is not a full replay of natural six-class combat and does not claim a new full-suite regression run. The previous checkpoint reported 361/361 available tests, with three historical tests unavailable.

## All current equipment — baseline and equal enhancement comparison
STR=Strength, DEX=Dexterity, INT=Intelligence, VIT=Vitality, WP=Weapon Power, DEF=Defense. Unlisted stats are zero. The +5 column uses the actual Blacksmith offer increment function and excludes optional gems. All items in a given slot gain the same enhancement bonuses at the same rank; differing rarity changes cost rather than incremental stats. Source details are authoritative catalog definitions, not claims about the user's inventory.

### Weapon

| Item | Source | Rarity | Base | +5 |
|---|---|---|---|---|
| Camp-Issued Iron Weapon | Camp Store | Common | +2 WP | +1 STR, +7 WP |
| Ashglass Edge | Tower 3 | Uncommon | +1 STR, +3 WP | +2 STR, +8 WP |
| Hollowforged Edge | Tower 17 | Epic | +2 STR, +7 WP | +3 STR, +12 WP |
| Glacier Tyrant’s Edge | Shattered Glacier / The Glacier Tyrant | Legendary | +15 WP | +1 STR, +20 WP |

### Helmet

| Item | Source | Rarity | Base | +5 |
|---|---|---|---|---|
| Scout’s Reinforced Helm | Camp Store | Common | +1 VIT | +1 INT, +6 VIT |
| Gilded Visor | Tower 5 | Rare | +1 INT, +2 VIT | +2 INT, +7 VIT |
| Sovereign Crown | Tower 25 | Legendary | +3 INT, +5 VIT, +2 DEF | +4 INT, +10 VIT, +2 DEF |
| Ironfrost Helm | Winter Citadel / Ironfrost Colossus | Epic | +6 VIT, +5 DEF | +1 INT, +11 VIT, +5 DEF |

### Armor

| Item | Source | Rarity | Base | +5 |
|---|---|---|---|---|
| Wayfarer’s Padded Armor | Camp Store | Common | +2 DEF | +1 VIT, +7 DEF |
| Wardenplate | Tower 7 | Rare | +1 VIT, +4 DEF | +2 VIT, +9 DEF |
| Sanctum Plate | Tower 20 | Legendary | +3 VIT, +8 DEF | +4 VIT, +13 DEF |
| Regent’s Bulwark | Frostveil Pass / The Frostgate Regent | Legendary | +3 VIT, +10 DEF | +4 VIT, +15 DEF |
| Winter Crown Plate | Winter Citadel / The Winter Crown | Legendary | +5 VIT, +15 DEF | +6 VIT, +20 DEF |

### Boots

| Item | Source | Rarity | Base | +5 |
|---|---|---|---|---|
| Pathrunner Boots | Camp Store | Common | +1 DEX | +6 DEX, +1 VIT |
| Ascendant Striders | Tower 10 | Epic | +3 DEX, +2 VIT | +8 DEX, +3 VIT |
| Dusk Striders | Tower 22 | Epic | +5 DEX, +3 VIT | +10 DEX, +4 VIT |
| Rimeclad Striders | Shattered Glacier / Rimeclad Giant | Epic | +5 DEX, +4 DEF | +10 DEX, +1 VIT, +4 DEF |

### Ring

| Item | Source | Rarity | Base | +5 |
|---|---|---|---|---|
| Wayfarer’s Silver Ring | Camp Store | Common | +1 DEX | +6 DEX, +1 VIT |
| Veilbound Ring | Tower 12 | Rare | +3 DEX, +1 VIT | +8 DEX, +2 VIT |
| Glasswing Signet | Frostveil Pass / Glasswing Drake | Epic | +4 DEX, +2 INT | +9 DEX, +2 INT, +1 VIT |

### Necklace

| Item | Source | Rarity | Base | +5 |
|---|---|---|---|---|
| Amber Focus Pendant | Camp Store | Common | +1 INT | +6 INT, +1 VIT |
| Inquisitor Pendant | Tower 15 | Epic | +4 INT, +2 VIT | +9 INT, +3 VIT |

## Findings and slot decisions

- Weapon: Camp → Ashglass → Hollowforged is a real progression. Glacier Tyrant’s Edge gives +8 WP but loses 2 STR versus Hollowforged at equal rank; it is an offensive upgrade for all classes under current basic/primary attack formulas (before floors/rounding). A +5 Hollowforged has 12 WP/3 STR; a fresh Glacier Edge has 15 WP/0 STR, so a freshly dropped item may not be better for basic attacks or Warrior techniques. Retain the Glacier reward; account for upgrade cost.
- Armor: Wardenplate → Sanctum Plate → Regent’s Bulwark → Winter Crown Plate is monotonic at equal rank. Winter Crown improves Regent by 5 DEF and 2 VIT (20 max HP). Keep all four.
- Boots: Ascendant Striders → Dusk Striders is monotonic. Rimeclad currently trades 3 VIT (30 max HP) for 4 DEF at identical DEX. Draft adjustment: +7 DEX/+3 VIT/+4 DEF, a strict upgrade at equal rank, still Epic. Do not apply before reviewing balance. At +3 Dusk grants +8 DEX, +3 VIT, so a fresh proposed Rimeclad is still not automatically superior for every encounter.
- Helmet: Ironfrost currently gives +1 VIT/+3 DEF but loses 3 INT vs Sovereign. The Crown's extra Intelligence is particularly useful to Mage/Necromancer and Mana-dependent builds. Draft Ironfrost: +7 VIT/+2 INT/+5 DEF, retaining a defense-versus-Mana tradeoff; keep Sovereign meaningful despite Epic/Legendary rarity ordering. +5 Sovereign also gains the ordinary +1 INT enhancement milestone.
- Ring: Glasswing vs Veilbound is +1 DEX/+2 INT/-1 VIT; a legitimate offensive/Mana sidegrade. Do not remove the alternative. Later Tower ring can provide a clearly stronger reward.
- Necklace: Inquisitor Pendant from Tower 15 is still the last necklace reward, no frontier replacement. Prioritize this slot in the next Tower chapter; do not add duplicate redundant rewards in each territory.

## Class usefulness, actual mechanics

All classes benefit from WP (basic attacks and techniques), DEF (flat damage reduction before percentage reductions), and VIT (+10 maximum Health per point, plus vitality-based incoming damage reduction rounded down). DEX improves basic attack damage, hit and critical chance, and some enemy avoidance subject to clamps. INT adds 2 maximum Mana per equipment point for Warrior, Assassin, Ranger and Paladin; 3 for Mage and Necromancer. These are stat inputs, not guaranteed DPS percentages. Current primary technique coefficients (before ranks, gear, crit and enemy defense): Warrior 1.75 STR; Assassin 1.35 DEX + .6 STR; Ranger 1.65 DEX; Mage 1.9 INT; Necromancer 1.55 INT; Paladin .8 STR + 1.1 INT. Necromancer's Soul Drain and Paladin's Radiant Smite also heal. Defensive and accuracy passives, tactical skills, limited mana, two total potions per encounter and boss phases affect actual survivability. Avoid comparing gear by summed raw stats or rarity alone.

## Enhancement economics

| Rarity | Expected Gold to +3 | +5 | +10 | +15 |
|---|---:|---:|---:|---:|
| Common | 556 | 1,692 | 11,081 | 81,667 |
| Uncommon | 742 | 2,257 | 14,778 | 108,897 |
| Rare | 1,051 | 3,198 | 20,936 | 154,272 |
| Epic | 1,484 | 4,514 | 29,555 | 217,791 |
| Legendary | 1,979 | 6,020 | 39,409 | 290,396 |

Expected costs sum each server attempt price divided by its success probability; failures spend Gold without destroying or downgrading gear. These are long-run means, not caps or guarantees; no socket costs included. At current rates, +15 Epic averages about 218k Gold and Legendary about 290k. Floor 25 gives 480 Gold per win; fresh Glacier Fang gives 330, and Winter Crown gives 1,250. These rates do not establish actual player affordability because recovery and contracts also matter. Avoid assuming every player has +15 gear for floor 30 or class advancement. Early test targets should use +3 to +5; higher enhancement should remain a real investment. Existing +3 weapon/armor gems add +2 WP/DEF respectively at 150 Gold; preserve them. Sold items retain enhancements and gems through buyback. Sale uses base+enhancement stats, not socket bonus, and repurchase is intentionally expensive. Consider a limited enhancement inheritance/salvage feature later only if economy review supports it; do not introduce it automatically.

## Confirmed defect — priority before Tower expansion

`equipment.mjs` → `applyResourceCaps` calculates HP/MP ceilings from base class and equipment but does not include earned advancement bonuses. Reproduced via actual authenticated equipment handler in an isolated schema-30 in-memory fixture with a synthetic promoted level-50 Mage. At full health/mana (1,200/421), equipping a +2 WP weapon returned HTTP 200 and reduced current resources to 1,080/361, although displayed maxima remained 1,200/421. Expected: both current values stay unchanged since neither stat changed. Defect affects equip/unequip/sell/enhance calls using this helper, including failed enhancement attempts. Do not claim original player's save has been affected. Fix by deriving both before and after caps from the same authoritative character-stat calculation used in combat/profile, incorporating advancement and keeping existing no-free-heal semantics; clamp only when appropriate. Add all-six-class promoted/unpromoted regression tests, verify equip/unequip, failed/successful enhancement, sale and replay, and preserve transaction/receipt integrity. No patch to this function made in this audit. Actual Guardian difficulty is another risk: 7,800 HP, 225 ATK escalating to 1.55x and 82 DEF versus a first-class level-50 hero, so validate survivability and mana consumption using natural builds before using it as the baseline for Tower 31+; no balance claim based on forced-health tests.

## Trial Tower 26–50: development targets (not implemented)

Tower 1–25 remains byte-identical. Existing Floor 25 Hollow Sovereign: Lv35, 1,320 HP, 82 ATK, 25 DEF, 1,100 first-clear XP and 480 Gold. Compare Frostveil Pass guardian Lv32, 1,450 HP, 94 ATK, 31 DEF; Glacier guardian Lv42, 3,300 HP, 144 ATK, 52 DEF; Winter Crown Lv52, 6,500 HP, 210 ATK, 78 DEF. These catalog numbers show that floor 26 should bridge the existing tower/map gap rather than start at post-Citadel boss strength. Keep unlocks sequential and no class/level gate for regular Tower floors. No mandatory class promotion for the main map or Demon Trials. Floor 30 must be attainable with suitable early second-map gear and normal leveling on all base classes; floor 31+ should feel much harder without promotion, but remain attemptable. Test viable builds on all six classes, normal battle HP/MP/potion limits, including repeat wins, actual server combat RNG and skills. Avoid balancing from a max-level or guaranteed-hit fixture. Add an elite/boss milestone at each fifth floor. Later chapters remain open-ended.

| Floor band | Build target | Proposed reward slots |
|---|---|---|
| 26–30 | First-class heroes with early second-map equipment and sensible upgrades | 28 necklace; 30 ring |
| 31–35 | Very difficult for original classes; level-50 advancement strongly encouraged | 35 weapon |
| 36–40 | Advanced class and strong upgraded gear | 40 armor |
| 41–45 | Advanced build optimization; possible late-map gear | 45 helmet |
| 46–50 | End-of-map / Demon Trial equipment investment target | 48 boots, 50 special milestone reward TBD |

Draft reward benchmarks, names not final: floor 28 Epic necklace +6 INT/+3 VIT (strict upgrade over Inquisitor at equal rank); floor 30 Epic ring +6 DEX/+3 INT/+2 VIT (strict upgrade over Glasswing and Veilbound); floor 35 Legendary weapon +19 WP/+3 STR (meaningful improvement over Glacier Edge). Later slot rewards will be specified against completed second-half map items, not finalized here. Floor 50 may warrant a rarer reward only if difficulty and economy support it; no new Mythic gear, ascension materials, free stars or star purchases are authorized by this draft. Stars require Demon Trial gameplay at map 2's end. Do not introduce Tower-based substitutes for that requirement. Preserve one-time first-clear reward entitlements after sale/buyback, replay Gold only, and existing wins. Existing item instances store rolled/base+enhancement bonuses as snapshots; any approved adjustment to existing gear needs an explicit, idempotent old-to-new delta applied to eligible inventory and buyback copies without discarding enhancements/gems or reissuing sold rewards. No silent catalog-only divergence. Audit prices/quotes and receipts before migration.

## Implementation order
1. Fix resource-cap regression and verify promoted/unpromoted gear mutations; review Guardian natural difficulty.
2. Approve and apply deliberate gear tuning with safe existing-item reconciliation if necessary.
3. Build floors 26–30, reward definitions and chapter UI, append migration for exact floor/enemy provenance and preserve history/cooldowns/potions; add unique premium artwork in batches. Validate base-class progression.
4. Build floors 31–35 and verify meaningful optional advancement advantage; extend later floors in bands after balance data, alongside second-map gear. Keep all future maps illustrated and extensible with geographic exit. No Gold-only equipment stars.
5. Preserve the user's existing save and all artwork. Keep four living logs. Windows playtesting of latest cumulative gameplay still pending; no separate install for this audit.
