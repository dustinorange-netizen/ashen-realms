# Stage 06.5 — Articulated Combat Rig

Version: **0.6.5**  
Date: 2026-12-02  
Baseline: exact Stage 06.4 v0.6.4 working tree and additive patch.

## Purpose

Stage 06.5 addresses the combat presentation issue where Dusahri's entire character image moved forward as one flat picture during attacks. The Assassin now uses a layered 2D image rig: each body part is a separate transparent PNG and receives its own transform/animation.

## What changed

- Added 10 transparent rig assets: hooded head, torso/shoulder assembly, waist, cloak, left/right dagger forearms, left/right thighs and left/right shins. The torso asset carries the shoulder and upper-arm armor so the assembled silhouette stays connected; the forearms and daggers articulate independently.
- Rebuilt the Assassin battlefield actor as layered DOM image parts. The profile portrait and saved character remain unchanged.
- Added independent idle breathing/head tilt/cloak movement; basic dual-dagger strike; two-beat Shadow Strike; combo; hit recoil; flee; victory and defeat poses. Torso/shoulders counter-rotate while the two dagger forearms swing on their own joints.
- Added dagger trail accents tied to the attack timing.
- Removed the old whole-actor lunge from the Assassin's attack, ability, retaliation, enemy-hit, victory and defeat choreography. Her feet remain planted while the upper body and limbs perform the action.
- Preserved the prior APNG assets as a resilient fallback if any rig part fails to load.
- Added creature-specific attack timing for Mire Slime, Thorn Stalker, Hollow Bandit and Grave Warden; existing approved premium enemy artwork and card art are unchanged.
- Kept the existing Ash Wolf claw sequence and the prior slash/claw effects.
- Updated package/build label to 0.6.5.

## Animation scope and honest limits

This is a layered 2D sprite rig, not a 3D model or a physics skeleton. It gives the Assassin independent head, torso, waist, cloak, arms, forearms/weapons and leg movement. The other hero classes and enemy creatures are not all independently rigged yet; their existing image/SVG animation and enemy-specific strike choreography remain in place. Dedicated full-body rigs for every class and every creature are a later visual milestone.

## Preservation

- Presentation-only. No server combat calculations, enemy stats, turn order, ability cost, health/mana, XP, gold, character progression, account/authentication or inventory data changed.
- No migration. SQLite schema remains version 4.
- No local database, credentials, `.env`, `node_modules`, Git metadata or cloud configuration included.
- The patch does not read, reset, replace or include `game/data/ashen-local.sqlite`.
- Do not run `db:init`.

## Verification

- Automated tests: 65 passed, 0 failed on Node.js 22.16.0.
- `node --check public/app.js` passed.
- `node --check src/server.mjs` passed.
- New 12 PNG rig parts are RGBA PNGs and explicitly served through the same-origin allowlist.
- Existing APNG fallback assets and schema 4 migration set are retained.
- CSS parser: 484 top-level rules, 0 parse errors; HTML parser accepted the document structure.
- Isolated HTTP smoke: health endpoint ready; page, app.js, style.css, all 10 rig PNGs and all five premium enemy WebPs returned HTTP 200 (18/18 routes).
- Headless Chromium visual preview was blocked by the environment policy (`ERR_BLOCKED_BY_ADMINISTRATOR`). Windows Chrome visual review is required after installation. No commit/push or deployment until user approval.

## Next review gate

Install using `docs/STAGE06_5_INSTALL.md`. Review Dusahri's idle pose, basic attack, Shadow Strike, combo/retaliation and hit response. Confirm that the actor no longer slides forward as one image and that her arms, daggers, torso, head, cloak and legs move separately. Also confirm the premium mob cards and current saved character progress remain intact.
