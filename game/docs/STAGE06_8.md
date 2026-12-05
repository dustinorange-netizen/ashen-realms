# Ashen Realms — Stage 06.8 Premium Pose-Based Battle Animation

Version: **0.6.8**  
Date: **2026-12-02**  
Baseline: exact Stage 06.7 v0.6.7 working snapshot.

## Purpose

The user's Windows Chrome review of Stage 06.7 failed the agreed final Option A acceptance gate. Dusahri still looked stiff in idle, the body-part motion did not read as natural articulation, and the slash effects carried more of the action than the character itself. The articulated rig is retired from active rendering. This stage implements the agreed Option B: full-body, authored pose sequences with the character and nameplate kept in a fixed battlefield position.

## Changes

- Replaced `makeAssassinRig` with `makeAssassinPose`, which selects complete transparent full-body pose sequences for idle, basic attack, Shadow Strike, combo/retaliation, hit, victory, defeat and flee.
- Reused the approved 4-frame idle, 16-frame dual-dagger attack, 4-frame hurt and 4-frame run APNG artwork. These are full-body illustrations with distinct poses, not independently rotated body-part cutouts.
- Created a faster Shadow Strike APNG, basic and Shadow Strike combo sequences, attack-to-victory sequences, and a hurt-to-kneeling-defeat sequence from the existing approved pose artwork.
- Added dedicated still poses for reduced-motion settings and stable victory/defeat states.
- Removed the old articulated-rig CSS and all active rig rendering. The old rig PNG source assets remain untouched on disk for rollback/reference but are no longer requested by the game renderer.
- Kept the Assassin battlefield actor, ground shadow and nameplate fixed. Only the full-body pose image changes; no character/nameplate lunge, rotation or translation is used for Assassin actions.
- Added a per-turn asset query key so a repeated APNG action restarts from its first frame instead of appearing frozen on a cached last frame.
- Preserved the existing premium enemy art, battlefield atmosphere, XP/Gold icons, Shadow Strike FX, combat log and battle controls.

## Preservation

Presentation-only. No changes to server-authoritative combat calculations, turn order, enemy stats, abilities, health/mana, XP/gold, account/session handling, character progression or saved encounters. No database migration; schema remains 4. Do not run `db:init`. No new dependencies, paid services, external image hosts or network services. The existing local SQLite database is not included in the patch and is not modified.

## Verification

- Full automated suite: **71 passed, 0 failed** on Node.js 22.16.0.
- `node --check` passed for `public/app.js`, `src/server.mjs` and the updated visual/regression tests.
- CSS parsed with **328 top-level rules and 0 parse errors**; HTML parsing passed.
- Isolated HTTP smoke: page, CSS, JS, health endpoint and all 11 new pose assets returned **200 OK** (15/15).
- Tests cover every pose asset, APNG frame structure, explicit same-origin asset allowlisting, fixed actor/nameplate behavior, reduced-motion stills, and retirement of the old rig renderer.
- The generated GIF preview is a source-art composite, not a browser screenshot. The Windows Chrome visual review remains the acceptance gate.

## Acceptance Gate

1. Idle: Dusahri holds the original full-body dagger-ready stance; the subtle APNG breathing/cape movement feels alive without a stiff rig.
2. Basic Attack: the 16-frame full-body lunge/slash sequence plays in place; her nameplate stays level and stationary.
3. Shadow Strike: the faster two-cut sequence plays with the existing purple double-slash FX.
4. Retaliation: the combined attack/recoil sequence plays, or the hurt APNG plays for an incoming hit.
5. Victory/defeat: the attack can finish on a raised-dagger victory pose; defeat settles into the kneeling pose. Labels remain horizontal.
6. Flee: the full-body run APNG plays and fades without sliding the actor/nameplate container across the screen.

If the pose sequences still look wrong in Chrome, stop and inspect the actual selected asset/state mapping rather than reintroducing the articulated rig. Do not commit, push or deploy until Dustin approves the browser result.
