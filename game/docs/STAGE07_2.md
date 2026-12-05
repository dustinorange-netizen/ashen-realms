# Stage 07.2 — Expanded Ashen Wilds

## Player-facing structure

The five starter encounters in The Forsaken Path remain the introduction. The regional map now opens five separate areas, each with five unique stronger enemies. Each area has four standard enemies and one guardian. Defeat the four standard enemies in any order to unlock the guardian; defeat the guardian to unlock the next area.

| Area | Target level band | Guardian |
|---|---:|---|
| The Blackened Treeline | 4–6 | Dreadmaw Bear |
| The Drowned Hollow | 6–8 | Mirehide Behemoth |
| Scavengers in the Ruins | 8–10 | Ruinblade Captain |
| Briars and Bone | 10–12 | Briarheart Colossus |
| The Forgotten Barrow | 12–15 | The Pale Castellan |

These are initial design targets. Encounter stats and rewards remain provisional until balance review.

## Temporary visual policy

To avoid blocking gameplay on premium image generation, v0.7.2 uses 25 distinct original SVG silhouette placeholders and five area-specific SVG battlefield backdrops. Placeholder status is visibly disclosed in roster cards and battles. Do not describe these assets as premium or final. Premium artwork can replace each SVG at the same asset path after approval, preserving the enemy IDs and gameplay data.

## Progression and side content

- The Forsaken Path is separate from the expanded area victories.
- Area progress is per character and derived from server-confirmed victory records.
- Flee and defeat do not count as victories.
- Cleared encounters can be replayed for their standard XP/Gold rewards.
- The optional Trial Tower is a separate branch; eligibility is proposed after completing the first three expanded areas. It is not an ending, endgame, or main campaign requirement.
- The main campaign continues beyond The Forgotten Barrow into future regions.

## Technical notes

- Schema 6 adds `area_id` provenance to combat encounters and validates allowed area/enemy pairs.
- Migration 006 is automatic and transactional. It preserves old character and combat data.
- `createCombat` remains disabled by default for test isolation; the local server explicitly enables the placeholder-ready expanded content.
- No inventory, item drops, equipment, crafting or playable tower implementation is included.
