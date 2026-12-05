# Stage 06.5 Install — Articulated Combat Rig

1. Stop the local server with `Ctrl+C`.
2. Back up `game\data\ashen-local.sqlite` to the Desktop or another location outside the repository.
3. Extract `Ashen_Realms_STAGE06_5_v0.6.5_PATCH.zip` into the repository root (`$HOME\Development\ashen-realms`) and allow the included `game/` files to merge/overwrite.
4. Open PowerShell in the `game` folder.
5. Run:

   ```powershell
   npm.cmd test
   ```

   Expected: **65 passed, 0 failed**.

6. Start the server:

   ```powershell
   npm.cmd start
   ```

7. Refresh Chrome with `Ctrl+F5`.
8. Open Dusahri's active encounter and inspect the idle motion. Her cloak, head, torso and limbs should have separate subtle movement.
9. Test **Attack**, **Shadow Strike**, and an enemy retaliation. Dusahri should remain grounded rather than sliding forward as one complete image; the shoulders, forearms, daggers, hips, legs and cloak should perform the action.
10. Confirm enemy artwork, XP/Gold icons, authenticated layout and saved Dusahri progress remain unchanged.

If a rig part fails to load, the prior Assassin APNG is retained as a fallback.

**Do not run `npm.cmd run db:init`.** This patch has no migration; schema remains version 4. It does not include, read, reset or replace `game\data\ashen-local.sqlite`. Keep the server bound to `127.0.0.1`; this is not a public release.

Do not commit/push or deploy until the Windows browser review is approved.
