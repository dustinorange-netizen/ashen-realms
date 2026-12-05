# Stage 08.1 — Adventure Hub and battle-first layout

## User-facing changes

The Ashen Realms interface is organized around four separate navigation tabs:

1. **World Map** — the expanded Ashen Wilds and its five distinct enemies per area.
2. **Introduction** — the original five-node Forsaken Path. It remains available for replay, but is no longer mixed into the expanded map screen.
3. **Repeatable Hunts** — optional starter-enemy battles that award XP and Gold without advancing story progress.
4. **Ashen Camp** — partial HP/MP recovery, the General Store, exactly four equipment slots (weapon, helmet, armor, boots), and the character's pack.

The World Map tab is locked until the player clears all five Introduction encounters. The Introduction tab remains accessible afterward.

## Battle-first layout

- Active and just-completed encounters render directly below the character heading and HP/MP bars.
- Battle controls remain attached to the battlefield.
- The tab navigation and its content render after the battle panel.
- Starting an encounter or submitting a combat action refreshes the server state and scrolls the page to the battle panel.
- Combat remains server-authoritative. The client only controls presentation and tab selection.

## Camp and equipment

The Ashen Camp tab contains the existing Stage 08 equipment system. The General Store sells only four modest Common items. The Trial Tower remains the planned source of better gear, but tower combat and rewards are not implemented. Wings and auras are not equipment slots.

## Preservation

- No schema change beyond migration 007 from Stage 08.0.
- Existing schema-6 saves migrate forward to schema 7 on normal server startup.
- Existing accounts, characters, levels, XP, Gold, HP/MP, route progress, encounters and receipts are preserved.
- Do not run `db:init`; never replace `game/data/ashen-local.sqlite`.
- Back up the complete `game/data/` directory with the server stopped before installing.

## Verification

- Full automated suite: 115 tests passed.
- Chromium fixture reviewed desktop and narrow/mobile tab layouts, active encounter placement, automatic scroll-to-battle, Intro/World separation, Camp store visibility, four equipment slots, and disabled purchase actions during active combat.
- The fixture uses mocked API responses and local art files; it is not a substitute for Dustin's Windows Chrome acceptance against the local SQLite save.
