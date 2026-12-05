# Stage 06.7 Install — Final Articulated Rig Repair

1. Stop the local Ashen Realms server with `Ctrl+C`.
2. Back up `game\data\ashen-local.sqlite` outside the repository.
3. Extract `Ashen_Realms_STAGE06_7_v0.6.7_PATCH.zip` into the repository root — the folder containing `.git` and `game/`. Allow the included `game/` files to merge/overwrite.
4. Open PowerShell in the `game` folder.
5. Run:

   ```powershell
   npm.cmd test
   ```

   Expected: **71 passed, 0 failed**.

6. Start the server:

   ```powershell
   npm.cmd start
   ```

7. In Chrome, press `Ctrl+F5` to bypass cached CSS.
8. Test with Dusahri: observe the initial idle stance, use **Attack**, use **Shadow Strike**, allow an enemy retaliation, and review victory/defeat.
9. Confirm the forearms rotate from the elbows, the torso/legs/cloak contribute to the attack, the daggers move in distinct cuts, and the nameplate remains level.
10. Confirm the existing account, character, health/mana, XP/gold and saved progress remain unchanged.

**Do not run `npm.cmd run db:init`.** No migration is included; SQLite schema remains version 4. The patch does not include or replace `game\data\ashen-local.sqlite`.

This is the final Option A review. If the rig still looks unnatural, stop and switch to Option B rather than issuing another round of rig tweaks. Do not commit/push or deploy until the browser result is approved.
