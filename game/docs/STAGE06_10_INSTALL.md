# Stage 06.10 Install

1. Stop the local Ashen Realms server.
2. Back up `game/data/ashen-local.sqlite` before replacing files.
3. Extract this patch into the repository root and merge the `game/` folder.
4. Confirm `game/public/art/mob-grave-warden-realistic.png` is present.
5. Run `npm.cmd test` from `game` if your full repository includes the four `migrations/*.sql` files.
6. Start with `npm.cmd start` and hard-refresh the browser with Ctrl+F5.

No database initialization or migration is required. Existing account and character progression remain in the same database.
