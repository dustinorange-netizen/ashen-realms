# Install v0.8.8 over v0.8.7
Stop the server. Back up the complete game/data folder. Extract this ZIP into the repository root (containing game/), replacing matching files. Open PowerShell in game and run `npm.cmd test` (148 tests). Only if all pass, run `npm.cmd start`. Refresh Chrome with Ctrl+F5. Do not run db:init, delete or replace the database. Schema remains 10.
Check the map markers and status counters, all ten Tower cards and battles, the inventory Sell button for equipped items, unequip/sell/buyback, and desktop/mobile layout.
