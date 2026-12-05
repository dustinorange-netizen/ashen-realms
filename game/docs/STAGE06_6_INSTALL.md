# Stage 06.6 Install — Grounded Combat Animation Polish

1. Stop the local Ashen Realms server with `Ctrl+C`.
2. Back up `game\data\ashen-local.sqlite` to the Desktop or another location outside the repository.
3. Extract `Ashen_Realms_STAGE06_6_v0.6.6_PATCH.zip` into the repository root — the folder containing `.git` and the `game` folder. Allow the included `game/` files to merge/overwrite.
4. Open PowerShell in the `game` folder.
5. Run:

   ```powershell
   npm.cmd test
   ```

   Expected: **68 passed, 0 failed**, including the new Stage 06.6 visual tests.

6. Start the server:

   ```powershell
   npm.cmd start
   ```

7. Refresh Chrome with `Ctrl+F5`.
8. With Dusahri, test **Attack**, **Shadow Strike**, and an enemy retaliation. Watch the forearms and daggers: they should swing from the elbow pivots while her feet remain planted.
9. Win and lose an encounter. The artwork may fall or collapse, but Dusahri's and the creature's nameplates must remain horizontal and readable.
10. Confirm the existing account, Dusahri, health/mana, XP/gold, and saved progress are unchanged.

**Do not run `npm.cmd run db:init`.** This patch has no migration; schema remains version 4. It does not include, read, reset or replace `game\data\ashen-local.sqlite`. Keep the server bound to `127.0.0.1`; this is not a public release.

Do not commit/push or deploy until the Windows browser review is approved.
