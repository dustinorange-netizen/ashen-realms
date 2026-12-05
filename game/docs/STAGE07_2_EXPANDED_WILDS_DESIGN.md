# Stage 07.2 — Expanded Ashen Wilds design checkpoint
Date: 2026-12-03 | Current installed baseline: 0.7.1 | Status: implemented in v0.7.2 with labelled temporary placeholder visuals

## User-directed correction
The user reviewed the live map and rejected the duplicate five starter fights. Each of the five numbered map locations must contain five distinct, stronger mobs. Preserve the existing five fights and the completed character route as the introductory Forsaken Path; do not reset any progression. The five location names and map geography are retained. The map becomes area travel rather than a direct starter encounter shortcut. The new 25 enemies are additional, not substitutions for the original five.

## Proposed roster and target difficulty
The names, art briefs, levels and fifth-enemy guardian role below are proposed design choices, not tested combat balance. Every new enemy target level is above the original roster maximum of 3. Actual HP, damage, defense, evasion, rewards, class balance and recovery economics require playtesting.

### 01 — The Blackened Treeline

| Enemy | Target level | Art direction |
|---|---:|---|
| Cinderback Boar | 4 | Charred boar with ember-lit tusks; charging silhouette |
| Emberwing Harrier | 4 | Broad-winged raptor with scorched feathers; diving silhouette |
| Blackbark Husk | 5 | Walking tree husk with split bark and root hands |
| Briarhorn Stag | 5 | Corrupted stag with sprawling thorn antlers |
| Dreadmaw Bear (guardian) | 6 | Massive scarred bear with a coal-black mane |

### 02 — The Drowned Hollow

| Enemy | Target level | Art direction |
|---|---:|---|
| Fen Leech | 6 | Oversized segmented leech with lamprey jaws |
| Rotspore Crawler | 6 | Fungal insect with bulbous spore sacs |
| Drowned Revenant | 7 | Waterlogged undead with torn burial cloth and dripping armor |
| Bogscale Basilisk | 7 | Low reptilian predator with mottled scales and crest |
| Mirehide Behemoth (guardian) | 8 | Huge amphibian brute with mud-plated hide |

### 03 — Scavengers in the Ruins

| Enemy | Target level | Art direction |
|---|---:|---|
| Ruin Skulker | 8 | Masked scavenger with twin hooked knives |
| Ironbound Marauder | 8 | Heavy raider carrying a two-handed iron maul |
| Ashen Crossbowman | 9 | Armored ranged mercenary with mechanical crossbow |
| Hexbound Sentry | 9 | Ancient rune-powered stone construct |
| Ruinblade Captain (guardian) | 10 | Armored captain with broad sword and damaged shield |

### 04 — Briars and Bone

| Enemy | Target level | Art direction |
|---|---:|---|
| Needlewing Moth | 10 | Giant predatory moth with needle-like proboscis and torn wings |
| Bramble Gnasher | 10 | Low four-legged beast with tangled thorn hide and heavy jaws |
| Vinebound Horror | 11 | Tall vine-entangled humanoid with grasping roots |
| Thornback Mantis | 11 | Angular mantis with barbed scythe forelimbs |
| Briarheart Colossus (guardian) | 12 | Towering root-and-stone guardian with glowing heartwood |

### 05 — The Forgotten Barrow

| Enemy | Target level | Art direction |
|---|---:|---|
| Barrow Wraith | 12 | Tattered floating spirit with spectral hands |
| Crypt Scarab | 12 | Oversized armored beetle with ancient engraved shell |
| Bonebound Archer | 13 | Undead archer with a long bone bow |
| Sepulcher Knight | 14 | Burial knight with rusted plate, sword and tower shield |
| The Pale Castellan (guardian) | 15 | Ancient crowned undead guardian wielding a ceremonial halberd |

## Proposed gameplay rules
- Finish the existing five-fight Forsaken Path prologue to open the first expanded area. Existing completed prologue saves qualify immediately; new accounts still progress through it.
- Map markers display 0/5 through 5/5 distinct victories in the new area. Travel opens its own encounter board; no automatic repeat of starter mobs.
- All five enemies must be defeated to unlock the next area. Suggested ordering: first four available within the area, guardian available after the other four victories. Replay cleared enemies for normal rewards; repeated victories do not advance the count.
- Keep starter hunts available. Fleeing, defeat and unrelated hunts never count as area clears. Server validates ownership, active encounters and gates; never accept client-defined enemy stats/rewards.
- Each new mob needs original full-body transparent artwork shared with its card, plus matching effects and a visual check. The user approved using honest temporary placeholder visuals so gameplay can proceed before premium image generation is available. The placeholders are explicitly labelled and are not presented as final artwork.
- The Trial Tower is an optional mid-campaign side branch, not the last map node or a campaign gate. Propose playable access after clearing expanded area 03 (all five distinct victories); the precise gate is subject to tuning. Preserve previously discovered marker visibility, but prologue completion alone does not grant playable access. Higher floors offer harder enemies and better equipment. The main map continues independently beyond areas 04 and 05 into future regions. Implement tower gameplay after equipment and loot.
- Revisit resource recovery and economy through all six classes before release; avoid forcing players to grind only for recovery.

## Technical implications
The current combat_encounters table has an enemy_id CHECK restricting it to the original five IDs (004_combat.sql), and route_node has a paired enemy-ID CHECK (005_route.sql). Adding the new catalog alone cannot make it playable. Plan a transactional forward migration (schema 6 candidate) preserving all encounter IDs, rows, request receipts, foreign keys, active battles, original route constraints and user characters. Keep legacy route_node semantics; add separate area encounter provenance, distinct-victory queries and gates. Ensure historical prologue victories never become new area victories. Verify migration on a copy, not the live save.

## Implementation status and remaining gates
1. Data/progression/API migration and regression tests are implemented in schema 6.
2. Map area selection and five-enemy encounter boards are implemented.
3. v0.7.2 uses 25 distinct creature SVG placeholders and five area-specific environment SVG placeholders. Premium artwork remains pending.
4. The full automated suite passes; six-class balance, reward pacing and Windows Chrome visual review remain outstanding.
5. The v0.7.2 patch is installable after a full backup of `game/data`; see `docs/STAGE07_2_INSTALL.md`.

The 25 enemy stat blocks are provisional and must be balanced through playtesting. Do not run `db:init` or replace the existing database.
