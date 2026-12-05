# Stage 08.2 — Accessible Adventure Hub, visible equipment and quick recovery

## User-requested corrections

Dustin reviewed v0.8.1 with Dusahri and requested three usability fixes: show equipped gear directly beneath the character stats in the left profile; make the free defeat recovery visible without having to discover the Ashen Camp tab; and move the complete World Map / Introduction / Repeatable Hunts / Ashen Camp navigation above the battlefield so the controls remain easy to reach.

## Implemented

- The left character profile now displays all four server-returned equipped slots immediately below the six character stat values: Weapon, Helmet, Armor and Boots. Each shows its icon, equipped item name and applicable bonus. Empty slots are clearly labelled. A compact **Manage** button selects Ashen Camp and scrolls to its equipment panel.
- The four-tab adventure navigation now renders before the active or most-recent battlefield. The selected tab's longer content (map, intro route, hunt roster or camp store) renders after the battlefield. The tab bar is sticky while the player scrolls through the encounter and selected section.
- Encounter auto-scroll now accounts for the sticky navigation height, keeping the battlefield visible below the tab bar instead of hidden behind it.
- When an encounter ends in defeat and Health is zero, the defeat result displays a prominent **Recover now · Free** action. The copy explains that the existing server-authoritative recovery restores 50% of maximum Health and Mana without Gold. The same free action remains in Ashen Camp.
- After recovery, the prior encounter result changes to a **RECOVERED / You have recovered** state, and the character returns to the idle pose rather than remaining in a defeated pose. The encounter history remains visible.
- The currently selected tab is preserved when combat data refreshes; the game no longer forcibly switches the player back to the encounter's associated tab after every turn.
- Mobile navigation remains a two-column tab grid; the four equipment slots display as a compact two-by-two grid. Defeat recovery stacks vertically and uses a full-width button on narrow screens.

## Preservation

- Presentation and navigation only; no database migration. Schema 7 remains current.
- No changes to character attributes, equipment bonuses, store prices, enemy stats, damage calculations, recovery amount, Gold costs, XP, rewards, progression or server-side ownership checks.
- The free recovery action continues to call the existing `/api/combat/recover` endpoint. No new recovery privilege or currency bypass was added; this is the same existing free 50% HP/MP emergency recovery made visible at the defeat screen.
- The existing Ashen Camp emergency recovery button remains available. Paid partial HP/MP services are unchanged.
- Do not run `db:init`, delete the SQLite database or replace `game/data/ashen-local.sqlite`.

## Verification

- Full automated suite: 120 passed, 0 failed.
- Chromium offline UI fixture with mocked server responses verified navigation DOM order (tabs → battle → selected tab content), sticky navigation after scrolling, all four equipped item names beneath stats, Manage → Ashen Camp navigation, defeat-screen free recovery, Camp recovery availability, one idempotency-key-bearing recovery request, HP restoration to the mocked 50% value, and recovered-state messaging.
- Desktop and 390px mobile layouts were inspected in Chromium. No JavaScript page errors.
- This is an isolated browser fixture, not a live connection to Dustin's Windows SQLite save. Windows Chrome acceptance is still required.
