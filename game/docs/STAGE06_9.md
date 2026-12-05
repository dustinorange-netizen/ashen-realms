# Ashen Realms — Stage 06.9 Combat & Camp Restoration Update

Version: **0.6.9**  
Date: **2026-12-03**  
Baseline: Stage 06.8 v0.6.8, preserving the approved full-body Assassin pose renderer.

## Purpose

Resolve the browser-review issues reported after Stage 06.8: Dusahri remained frozen on the final frame of an attack, several starter creatures still appeared as placeholder-like boxed art, and all enemy types shared essentially the same claw-style attack. Add a paid HP/MP restoration service so the player does not need to wait until defeat to recover.

## Changes

### Assassin animation recovery
- Attack, Shadow Strike, combo/retaliation and incoming-hit APNGs now return automatically to the approved looping idle/breathing image after their authored one-shot sequence completes.
- Return timing follows the actual pose sequence duration; reduced-motion mode returns to the static idle pose instead of starting a looping APNG.
- Victory, defeat and flee remain terminal poses/states and are not forced back to idle.
- The actor, ground shadow and nameplate remain fixed. The retired articulated rig is not reintroduced.

### Creature artwork and unique attacks
- Mire Slime uses its transparent full-body premium WebP as the primary battle art. Hollow Bandit and Thorn Stalker now use original full-body local SVG scene illustrations instead of their boxed portrait assets. Premium WebP fallbacks remain local. Ash Wolf and Grave Warden retain their approved premium WebP battle art.
- Ash Wolf and Grave Warden retain their approved premium WebP battle artwork.
- Each enemy now has a distinct attack and impact treatment: Ash Wolf bite, Mire Slime surge/acid splash, Hollow Bandit weapon cleave/steel impact, Thorn Stalker pounce/thorn impact, and Grave Warden rune strike/violet impact.
- Enemy artwork moves independently of the nameplate; shared actor-container lunge is disabled for enemy attacks.

### Ashen Camp restoration
- Adds a **Restore HP & MP** service available between encounters whenever either resource is below maximum.
- Full restoration cost is calculated server-side as **1 Gold per 10 combined missing HP and MP, rounded up** (minimum 1 Gold). Example: 155 combined missing points cost 16 Gold.
- The service refills both resources to their current maximum and deducts the exact Gold cost in the same database transaction.
- Restoration is blocked during an active encounter, when already fully restored, or when the character cannot afford it. Request receipts preserve idempotency so a retry cannot charge twice.
- Existing free emergency recovery after defeat remains available at 50% HP/MP, preventing a no-Gold softlock. Players with enough Gold may instead buy a full restore after defeat.

## Preservation

- Existing login/session handling, account ownership, character IDs, character levels, XP, saved encounters and local SQLite database remain intact.
- Uses the existing `characters.gold`, `health` and `mana` fields. **No database migration; schema remains 4. Do not run `db:init`.**
- No credentials, local database, migrations, cloud resources or secrets are included in the patch.
- No external image hosts, new runtime dependencies, paid services, commit, push or deployment.

## Verification

- Automated tests cover paid restoration cost, affordability, transaction/idempotency, active-encounter blocking, full-resource rejection and free emergency recovery.
- Visual/source tests cover Assassin idle return, full-body creature assets, distinct enemy attack states and impact effects.
- JavaScript syntax, CSS parsing, SVG XML validation and local HTTP asset/API smoke checks are required before user installation.
- Windows `npm.cmd test` and Chrome review remain the final acceptance gate.

## Browser acceptance

1. Login with the existing account and confirm Dusahri, level, XP, Gold and progress are unchanged.
2. Use Attack and Shadow Strike. Each action must finish and return to the breathing/bouncing idle guard pose.
3. Test Ash Wolf, Mire Slime, Hollow Bandit, Thorn Stalker and Grave Warden. Their attacks must be visibly different and their labels remain steady.
4. Between encounters, verify Restore HP & MP shows a Gold cost, refills both bars to maximum and deducts that cost once.
5. Verify insufficient Gold disables the paid restore, active battles block restoration, and full HP/MP hides the service.
6. Verify free emergency recovery still works after defeat.

Do not commit, push or deploy until Dustin approves the Windows Chrome result.
