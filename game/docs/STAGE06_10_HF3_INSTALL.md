# Stage 06.10 HF3 — Ashen Camp Recovery Button Layout

## Purpose
Place the Restore Health and Restore Mana actions on the same horizontal line in the Ashen Camp Rest & Recover panel. The two actions use equal-width columns, smaller responsive button typography/padding, and may wrap their label internally rather than moving one button below the other. If only one recovery action is available, it spans the full row.

## Preserved behavior
- Each recovery remains a separate purchase.
- Each service restores up to 35% of its maximum resource, capped by the missing amount.
- Existing level-scaled Gold costs and server-side affordability checks are unchanged.
- No changes to combat balance, rewards, enemy stats, artwork, authentication, character progression, saved encounters or SQLite data.
- No schema change or database migration. Do not run `db:init`.

## Included compatibility fix
This overlay also includes the two Stage 06.10 HF2 historical test assertion corrections (`test/stage066.test.mjs` and `test/stage067.test.mjs`). This makes HF3 safe to install whether HF2 was already applied or not.

## Install
1. Extract the ZIP into the repository root: `Development\ashen-realms` — the folder that contains `game`.
2. Allow the `game` folder to merge and overwrite the included files.
3. In Chrome, hard-refresh Ashen Realms with `Ctrl+F5`. The local server does not need a restart because this patch changes only browser assets, tests and documentation.
4. In PowerShell, from `Development\ashen-realms\game`, run:

```powershell
npm.cmd test
```

5. Review the Ashen Camp panel after a victory: Restore Health and Restore Mana should appear side by side on one line. Their labels may wrap inside their own buttons on narrow screens, but the two buttons must remain in the same row.

Do not delete `game\data`, reset the character, run `db:init`, or replace the local database.
