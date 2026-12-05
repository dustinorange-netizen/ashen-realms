# Stage 06.2 Install — Ash Wolf Premium Creature Pass

1. Stop the local server with `Ctrl+C`.
2. Extract `Ashen_Realms_STAGE06_2_v0.6.2_PATCH.zip` into the repository root (`$HOME\Development\ashen-realms`) and allow the included `game/` files to merge/overwrite.
3. Open PowerShell in the `game` folder.
4. Run `npm.cmd test`. Expected: all tests pass.
5. Run `npm.cmd start`.
6. Refresh the browser with `Ctrl+F5`, start or continue an Ash Wolf encounter, and inspect the creature art, idle glow, attack, hit and victory/defeat presentation.

Do not run `npm.cmd run db:init`. Do not delete or replace `game/data/ashen-local.sqlite`. This patch has no migration and does not touch saved player data.
