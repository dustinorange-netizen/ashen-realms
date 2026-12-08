# Region 02 route foundation

**Version:** 0.9.5-map.1 · **Schema:** 25 · **Intermediate development checkpoint**

## Locked user requirements

- Approximately halfway through map two: class change at level 50, plus a class-change quest and a difficult boss victory yielding the necessary item.
- At map two's end: Demon Trials, the exclusive gameplay source for the star-ascension requirement. Gold alone is never sufficient.
- Existing characters, gear, gem sockets, and approved art must be preserved.

## Route development draft

| Route | Territory | Status |
|---|---|---|
| 01 | Frostveil Pass | Existing, 5 encounters, level 22 entry |
| 02 | Shattered Glacier | Proposed, next playable territory |
| 03 | Winter Citadel | Proposed |
| Midpoint | Class Advancement | Level 50 + quest + hard boss + item |
| 04 | Ashen Fissures | Proposed |
| 05 | Obsidian Descent | Proposed |
| 06 | Abyssal Gate | Proposed |
| Finale | Demon Trials | Planned; required for future stars |

The existing Region 02 is assumed to be the beginning of the intended expanded map. All new place names and count are provisional. No new encounter actions are exposed.

## Next implementation slice

Build Shattered Glacier as a playable five-enemy territory with four distinct escalating fights and a guardian; preserve the prior Pass's exact enemy names, gates, art and rewards. Propose a level progression toward 50, then tune using all six classes. Use explicit encounter area/enemy provenance, a forward-only transactional migration, first-clear reward handling, and tests for access, ownership, replays, legacy saves and art delivery. Do not generate star or class-change awards prematurely.

## Verification

The three added tests verify route structure, level and previous-region gating, nonplayable milestones, schema 25, and rendering. Focused suite: 20/20. Reconstructed regression: 334/334. Original suite reconstruction is incomplete, and Windows visual/gameplay acceptance is pending. No installation now.
