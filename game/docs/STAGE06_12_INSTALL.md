# Stage 06.12 v0.6.12 — Windows Overlay Installation

This is an additive presentation-only overlay for the existing Ashen Realms repository. It is not a fresh install and does not replace the local database.

1. Close the Ashen Realms browser tab.
2. Stop the local server with Ctrl+C.
3. Preserve the existing `game/data/` folder and SQLite database.
4. Extract `Ashen_Realms_STAGE06_12_v0.6.12_PATCH.zip` into the repository root (the folder containing `game/`) and allow the included files to merge/overwrite.
5. Open PowerShell in the existing `game/` folder and run:

```powershell
npm.cmd test
```

6. If tests pass, run `npm.cmd start`, then refresh Chrome with Ctrl+F5.

## Visual review
- Confirm Dusahri and existing character progression are unchanged.
- Scroll to “Choose a creature to challenge”. Confirm all five cards show their complete creature artwork in consistent contained framing.
- Specifically confirm Hollow Bandit is full-body (not a close-up portrait) and Thorn Stalker shows its full spread of legs (not a cropped close-up).
- Confirm card names, levels, XP/Gold rewards and descriptions remain readable and clicking each card still starts that encounter.
- Confirm Ash Wolf, Mire Slime and Grave Warden still look as before.

## Safeguards
- Do not run `npm.cmd run db:init` or `node src/init-db.mjs`.
- Do not delete, rename, replace or move `game/data/ashen-local.sqlite`.
- Do not create a new account or character to test this visual patch.
- Do not commit, push or deploy until the user approves the browser review.
