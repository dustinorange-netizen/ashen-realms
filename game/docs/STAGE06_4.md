# Stage 06.4 — Creature & Interface Polish

Version: 0.6.4

## Purpose
Address the visual inconsistencies visible in the Windows browser review after Stage 06.3, without touching Dusahri's saved character, authentication, combat calculations, rewards or progression.

## Changes
- Replaced the remaining starter enemy cartoon placeholders with premium dark-fantasy encounter artwork for Mire Slime, Hollow Bandit, Thorn Stalker and Grave Warden. The Ash Wolf's existing premium WebP is preserved. The new art is used in the bottom encounter cards and when the corresponding creature is selected for battle.
- Retained the prior SVG artwork as a same-origin fallback if a premium WebP cannot load.
- Added separate purple XP-star and gold-coin SVG icons to the character resource display and victory reward panel.
- Fixed the authenticated gate visibility bug. The browser's author stylesheet had overridden the browser default for the HTML `hidden` attribute on styled forms. A global `[hidden]` rule now guarantees that login and registration fields stay hidden after successful authentication; the gate heading and status line also disappear while signed in.
- Moved character creation out of the active character/game card and into a dedicated modal. A small **New adventurer** control opens it when another slot is available; accounts with no characters are prompted to create their first hero.
- Updated the visible build label to Stage 06.4 / v0.6.4.

## Artwork notes
- Mire Slime is a transparent high-detail cutout.
- Hollow Bandit, Thorn Stalker and Grave Warden use premium framed encounter artwork derived from the current visual direction. These are not yet individually rigged 3D/2D models; their movement remains the existing presentation choreography. Dedicated full-body frame sequences for every mob remain a later animation pass.
- The existing Ash Wolf premium cutout and Dusahri portrait/APNG sequences are unchanged.

## Scope and preservation
- Presentation-only. No combat engine, character service, authentication service, account, XP/gold calculation, inventory, character progression or database module was changed.
- No database migration. Schema remains version 4. **Do not run `db:init`.**
- No player database, credentials, `.env`, `node_modules`, Git metadata or cloud resources are included.
- Existing local SQLite data remains on the user's computer and is not replaced by this patch.

## Verification
- Automated tests: 63 passed, 0 failed on Node.js 22.16.0.
- `node --check public/app.js` passed.
- `node --check src/server.mjs` passed.
- CSS parse: 317 top-level rules, 0 parse errors.
- HTML parser accepted the page structure; one auth form, one character-creation dialog.
- Isolated local HTTP smoke: health endpoint ready; page, CSS, JS and all five premium enemy WebPs returned HTTP 200.
- Isolated registration, login, session readback, character creation, roster readback and combat overview all passed; five enemies returned.
- Chromium visual screenshot attempt was blocked by the environment's organization policy. The required final visual review is still the user's Windows Chrome review after installation.

## Next review gate
Install the additive patch on the Windows development computer, run the test suite, start the local server, and confirm that the signed-in page no longer shows login fields or a character-creation box under the game. Check XP/Gold icons and all five enemy cards, then try a battle against at least one of the newly illustrated enemies. Do not commit/push or deploy until the user approves the browser result.
