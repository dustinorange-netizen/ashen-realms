# Stage 06.11 v0.6.11 - Windows Overlay Installation

This is an additive presentation-only overlay for the existing Ashen Realms repository. It is not a fresh install and does not replace the local database.

## Before installing
1. Close the Ashen Realms browser tab.
2. In the PowerShell window running the local server, press `Ctrl+C` to stop it.
3. Keep the existing `game/data/` folder exactly as it is. The patch does not contain a `data/` folder or any SQLite database.

## Apply the patch
1. Extract `Ashen_Realms_STAGE06_11_v0.6.11_PATCH.zip` into the repository root - the folder that contains the `game` directory.
2. Allow Windows to merge the included `game` folder and overwrite only the files included in the patch.
3. Open PowerShell in the existing `game` folder.
4. Run:

```powershell
npm.cmd test
```

5. If all tests pass, start the existing local server:

```powershell
npm.cmd start
```

6. Open/refresh the existing local Ashen Realms tab with `Ctrl+F5` and sign in with the existing account.

## Visual acceptance
- Confirm Dusahri and the existing character progression are still present.
- Start a Hollow Bandit encounter and confirm the full-body realistic Bandit appears in the battlefield, not a boxed portrait or SVG placeholder.
- Start a Thorn Stalker encounter and confirm the full-body realistic creature appears with all legs visible and no white/opaque image rectangle.
- Check that Attack, Shadow Strike, enemy retaliation, hit feedback and the enemy defeat state still animate without covering the combat controls, text or nameplates.
- Check the enemy selection cards and the Ashen Camp recovery controls remain readable and functional.
- Send screenshots of both encounters for final visual review.

## Important safeguards
- Do not run `npm.cmd run db:init` or `node src/init-db.mjs`.
- Do not delete, rename, replace or move `game/data/ashen-local.sqlite`.
- Do not create a new account or character just to test this overlay.
- Do not commit/push or deploy to Cloudflare until the user approves the browser review.
