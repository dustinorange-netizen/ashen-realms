# Ashen Realms — Stage 07 World & Region Progression Design

**Status:** Design draft for Dustin's review — not implemented or canon-locked  
**Prepared:** 2026-12-03  
**Current code baseline:** v0.6.12 candidate  
**Database baseline:** SQLite schema 4 (unchanged)

## 1. Purpose

Turn the current repeatable single-enemy combat prototype into a structured adventure with a readable world map, region routes, unlockable encounters and story/quest milestones. Stage 07 begins with one complete progression slice in the existing starting world; it does not attempt to build every future region at once.

This document separates confirmed project facts from proposed design decisions. Nothing in the proposed sections is considered final canon or an approved implementation until Dustin reviews it.

## 2. Confirmed foundation

- Ashen Realms is an original browser RPG for desktop and mobile, currently a local single-player prototype.
- The starting world is **The Ashen Wilds**.
- The current encounter area is **The Forsaken Path** (shown in the UI as Area 01 — The Ashen Wilds).
- The existing world description calls the Ashen Wilds a cursed wilderness where remnants of a fallen kingdom linger.
- Five starter enemies already exist in server-side combat definitions:
  - Ash Wolf — Level 1; 44 HP; 34 XP; 11 Gold.
  - Mire Slime — Level 1; 55 HP; 30 XP; 10 Gold.
  - Hollow Bandit — Level 2; 70 HP; 52 XP; 19 Gold.
  - Thorn Stalker — Level 2; 64 HP; 58 XP; 23 Gold.
  - Grave Warden — Level 3; 104 HP; 96 XP; 41 Gold.
- Grave Warden is described as an ancient sentinel guarding a forgotten barrow and is already presented as an elite encounter in the current UI.
- Existing combat, XP/Gold rewards, character progression, recovery, authentication and saved character data are server-authoritative and persistent.
- Earlier approved visual concepts include a five-node region progress strip, locked/unlocked route nodes, a world/region panel, and a separate “choose a creature to challenge” list.

These values and existing behaviors are reference facts, not targets for balance changes in Stage 07.

## 3. Recommended world structure

Use a simple hierarchy so the game can grow without redesigning navigation later:

1. **World** — the larger setting of Ashen Realms.
2. **Region** — a major geographical/story territory (the first unlocked region is The Ashen Wilds).
3. **Area / Route** — a named adventure location inside a region (the first route is The Forsaken Path).
4. **Encounter Node** — an individual story encounter, challenge or future boss milestone on the route.

Only The Ashen Wilds and The Forsaken Path are confirmed names at this point. Future region names and lore remain open.

## 4. Proposed first route: The Forsaken Path

**Recommendation:** represent the first route as five connected encounter nodes, matching the five-node progress concept already present in earlier Ashen Realms UI references.

| Node | Existing encounter | Existing level | Proposed route role |
|---|---|---:|---|
| 1 | Ash Wolf | 1 | First threat / combat introduction |
| 2 | Mire Slime | 1 | Second threat / environmental danger |
| 3 | Hollow Bandit | 2 | Human scavenger / signs of activity in the ruins |
| 4 | Thorn Stalker | 2 | More dangerous predator / route pressure |
| 5 | Grave Warden | 3 | Ancient barrow sentinel / route guardian milestone |

The route order is a proposal based on the existing enemy roster, descriptions and levels. It does not change enemy stats, rewards, identities or combat behavior. Grave Warden is proposed as the route's guardian milestone; dedicated multi-phase boss mechanics remain a later stage.

### Node state and unlock rules (proposed)

- New characters begin with Node 1 available.
- Winning a node records it as cleared and unlocks the next node.
- A node can be replayed after clearing it, so players can revisit encounters and earn the existing combat rewards.
- Fleeing or being defeated does not clear a node and does not unlock the next one.
- The route is complete when Node 5 is cleared.
- The map displays locked, available, active and cleared states distinctly.
- Only server-confirmed victory may update progression; browser-side state is never trusted for unlocks.

### Preserve the existing creature cards

The current **“Choose a creature to challenge”** cards should remain available as a repeatable free-challenge / hunt-board feature. They should not be removed or silently converted into the story route. The new route map should be a separate, clearly labeled way to play the guided adventure.

This preserves the useful existing behavior while giving the game a proper progression path. The exact label and placement of the repeatable hunt board can be polished after the route flow is approved.

## 5. World and route presentation

### World map

- Show The Ashen Wilds as the only confirmed unlocked starting region.
- Future region slots may be shown as locked silhouettes, but do not invent names, descriptions or unlock requirements yet.
- Selecting the Ashen Wilds opens its region view.

### Region view

- Show a cinematic Ashen Wilds landscape, the region name and a short description consistent with the existing “cursed wilderness / fallen kingdom” wording.
- Show The Forsaken Path as Area 01.
- Use the five-node connected path with a clear current-node highlight, cleared markers and locked nodes.
- Keep the UI responsive and preserve the existing dark gothic / gold visual identity.

### Route node view

Each node should have a concise title, enemy/encounter identity, status, and a short piece of atmospheric text. Do not add large blocks of lore that obscure the battle or make the route hard to use on mobile.

## 6. Story and quest flow — proposed, not canon

The only established story framing is that the Ashen Wilds are cursed and the remnants of a fallen kingdom linger there. The following are optional story beats to connect the existing enemies into a coherent first route:

1. **The Blackened Treeline:** predators have moved closer to the old road (Ash Wolf).
2. **The Drowned Hollow:** a corrosive creature inhabits a waterlogged stretch beside the path (Mire Slime).
3. **Scavengers in the Ruins:** a desperate bandit has been searching the old road and ruins (Hollow Bandit).
4. **Briars and Bone:** a swift hunter has made the overgrown approach dangerous (Thorn Stalker).
5. **The Forgotten Barrow:** the Grave Warden guards an ancient burial site and marks the route's final milestone.

These are narrative suggestions derived from the existing enemy descriptions and setting mood. They are not established lore. Dustin must approve or revise them before they become canon.

### Quest categories (proposed future structure)

- **Main Path objectives:** guide the player through the five route nodes and unlock the next story beat.
- **Side quests:** optional tasks in a region that add context and rewards without blocking the main route.
- **Hunts / bounties:** repeatable objectives using the existing challenge-card enemy roster.

Stage 07's first implementation should keep quest scope small: one introductory main-path objective and node completion tracking. Side quests, branching dialogue and complex quest chains can follow once the base route works.

## 7. Progression and reward rules

- Preserve existing enemy XP and Gold values during the first route implementation.
- Do not add item drops, equipment, crafting materials or inventory rewards in Stage 07; those belong to later dedicated stages.
- Avoid granting duplicate one-time story rewards on replay. Repeatable combat rewards remain governed by the existing combat rules unless a separate, approved reward policy is designed.
- Proposed default: route progress is saved per character, consistent with character-owned progression. This needs Dustin's approval before database design.
- The current Ashen Camp recovery service remains available between encounters; do not change its pricing or recovery amounts as part of world progression.

## 8. Technical approach after design approval

The existing prototype has no complete world map, route-node progress, quest state or region unlock system. These must be added deliberately rather than simulated only in the browser.

Recommended implementation slices:

1. **Stage 07.1 — Progression data design:** decide whether route completion is per-character; define node/quest state and idempotent completion rules. Plan an additive SQLite migration only if required.
2. **Stage 07.2 — Server-authoritative route API:** authenticated character ownership checks; server-defined node order and unlocks; victory-only progression; replay behavior; idempotency and concurrency tests.
3. **Stage 07.3 — World / region / route UI:** world map entry, Ashen Wilds region screen, five-node Forsaken Path, clear locked/available/cleared states, responsive layout.
4. **Stage 07.4 — First story objective:** introductory main-path objective and completion text tied to the route, without introducing inventory or item drops.
5. **Stage 07.5 — Full verification:** migration backup/restore checks if schema changes, regression suite, HTTP smoke, mobile layout review and Windows browser review.

All progression decisions must remain server-authoritative. A future schema migration must be additive, separately tested and backed up. Never run `db:init` or replace the user's local database to add progression.

## 9. Explicitly out of scope for Stage 07

- Inventory, equipment, item drops, loot tables and crafting.
- Dedicated multi-phase boss combat and boss arenas.
- Additional fully authored regions beyond the first route.
- Real-time multiplayer, chat, guilds, trading or leaderboards.
- Public deployment, paid services or cloud infrastructure.
- Any change to existing combat balance, enemy rewards, character stats or recovery costs unless separately requested and approved.

## 10. Decisions for review before implementation

1. **Five-node route:** approve the proposed Ash Wolf → Mire Slime → Hollow Bandit → Thorn Stalker → Grave Warden sequence, or change the order.
2. **Grave Warden:** use it as the first route's final guardian milestone, while reserving true multi-phase boss systems for a later stage?
3. **Repeatable cards:** keep “Choose a creature to challenge” as a separate repeatable hunt board alongside story progression?
4. **Progress ownership:** save story/route completion separately for each character, rather than sharing it across all characters on an account?
5. **Story tone:** approve the five proposed story beats, or keep the first route mostly atmospheric until a larger lore/story arc is decided?

## 11. Release and handoff gates

- Stage 06.12 remains a presentation-only candidate until Dustin confirms the five selection cards look correct in his Windows browser.
- This Stage 07 document is design-only. No application code, database, schema, account, character or progression data has been changed by preparing it.
- Do not implement the Stage 07 data model or UI until Dustin approves the route structure and the decisions above.
