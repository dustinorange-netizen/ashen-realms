# Stage 06.7 — Final Articulated Rig Repair

Version: **0.6.7**  
Date: **2026-12-02**  
Baseline: exact Stage 06.6 v0.6.6 working snapshot.

## Purpose

One final, bounded attempt to make the existing 10-layer Assassin rig look natural and visibly articulated before switching to the approved pose-based fallback approach.

## Root cause found

The Stage 06.6 forearm cutouts were rotated around incorrect transform origins. The transparent source images place the elbow attachment at the outer edge of each forearm layer and approximately 46% down its height. Stage 06.6 instead used 80%/18% for the mirrored left forearm and 20%/18% for the right forearm. This made the arm rotate around a point away from the actual elbow and prevented a convincing jointed movement.

## Changes

- Repositioned the mirrored left forearm to the torso's left elbow seam and set its pivot to `100% 46%`.
- Repositioned the right forearm to the torso's right elbow seam and set its pivot to `0% 46%`.
- Rebuilt the ready stance asymmetrically: the off-hand dagger rests low/back while the forward dagger remains in a readable guard position.
- Added a coordinated basic attack with two alternating dagger cuts, torso/hip counter-rotation, head tracking, cloak follow-through, a forward rig-only lunge, and thigh/shin steps.
- Added a stronger two-cut Shadow Strike, a distinct end-of-turn defensive recoil, an incoming-hit guard reaction, a one-dagger victory salute, a knee-buckling defeat and a limb-driven flee cycle.
- Kept all movement on the rig or its individual artwork layers. The battlefield actor wrapper and nameplate remain fixed and level.
- Retained the original transparent PNG parts, portrait, APNG fallback, enemy artwork, UI, combat system, authentication and saved progression.

## Preservation

Presentation-only. No changes to combat calculations, turn order, enemy stats, abilities, HP/MP, XP/gold, character progression, inventory, account/session handling, or SQLite data. **No database migration; schema remains 4. Do not run `db:init`.** No new dependencies or external services.

## Verification

- Full automated suite: **71 passed, 0 failed** on Node.js 22.16.0. The four pre-existing migrations were present in the verification working copy; no migrations are included in this patch.
- `node --check` passed for `public/app.js`, `src/server.mjs` and `test/stage067.test.mjs`.
- CSS parsed: **627 rules, 0 errors**. HTML parse passed.
- Isolated HTTP smoke: page, CSS, JS, torso, both forearms and premium Ash Wolf art returned HTTP 200.
- Original rig PNGs, hero fallback/APNG assets and premium monster artwork were byte-identical to the Stage 06.6 source.
- Windows Chrome remains the visual acceptance gate. This is the final Option A attempt, not yet a user-approved result.

## Acceptance gate

On the user's Windows browser, confirm:

1. Idle: elbows look connected, arms hang naturally, one dagger is forward and the other low/back; no T-pose or detached joints.
2. Basic Attack: torso leans, one dagger cuts, the other follows, legs step, and the cloak reacts; the whole hero/nameplate does not slide.
3. Shadow Strike: two clearly visible, distinct cuts with the stronger purple effect.
4. Enemy retaliation: Dusahri visibly recoils and brings her daggers into guard.
5. Victory/defeat: pose settles naturally and all labels remain horizontal.

If the rig still looks stiff, disconnected or artificial at this gate, stop articulated-rig work and switch to Option B: premium pose-based battle animation. Do not keep adding CSS tweaks.


## Final Windows Browser Review — Failed

Dustin's December 2, 2026 screenshots confirmed that the final articulated attempt still did not look natural. Dusahri's idle remained stiff, the arm/weapon articulation did not read convincingly, and the slash FX were carrying most of the action. Per the agreed pass/fail rule, Option A is closed. Do not make another CSS/rig tweak round. Stage 06.8 replaces the active renderer with Option B full-body pose-based animation.
