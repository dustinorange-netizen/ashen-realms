# Stage 06.4 Install — Creature & Interface Polish

1. Stop the local server with `Ctrl+C`.
2. Back up `game\data\ashen-local.sqlite` to the Desktop (or another location outside the repository).
3. Extract `Ashen_Realms_STAGE06_4_v0.6.4_PATCH.zip` into the repository root (`$HOME\Development\ashen-realms`) and allow the included `game/` files to merge/overwrite.
4. Open PowerShell in the `game` folder.
5. Run:

   ```powershell
   npm.cmd test
   ```

   Expected: **63 passed, 0 failed**.

6. Start the server:

   ```powershell
   npm.cmd start
   ```

7. Refresh Chrome with `Ctrl+F5`.
8. Confirm that the login form and “Enter the Realms” gate are hidden while signed in; the account strip remains visible.
9. Confirm the character-creation form is no longer below the active game. Use **New adventurer** if you want another slot; the first-character dialog appears automatically only when the account has no heroes.
10. Confirm XP and Gold icons, then inspect Ash Wolf, Mire Slime, Hollow Bandit, Thorn Stalker and Grave Warden cards. Start a fight against at least one of the newly illustrated enemies.

**Do not run `npm.cmd run db:init`.** This patch has no migration; schema remains version 4. It does not include, read, reset or replace `game\data\ashen-local.sqlite`. Keep the server bound to `127.0.0.1`; this is not a public release.
