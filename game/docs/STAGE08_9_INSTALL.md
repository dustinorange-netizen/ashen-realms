# Install Ashen Realms v0.8.9 over v0.8.8
1. Stop the existing server with Ctrl+C and back up the entire game/data folder outside the repository.
2. Extract this overlay into the repository root (containing game/), allowing replacement of matching source files.
3. In game/, run `npm.cmd test`. Expected: 151 passed, zero failed. Only then run `npm.cmd start` and refresh Chrome with Ctrl+F5.
4. Verify Adventure and Trial Tower navigation, locked Tower for early characters, no navigation out of an active fight, World Boss/Rankings explicitly disabled, readable six gear cards and Unequip actions, Briars and Bone board and battle background, and no stale temporary-art labels.
5. Confirm map progress and all existing equipment remain unchanged. Test equipped item sale protection and normal unequip/sell/buyback as desired.
No migration: schema 10. Do not run db:init or replace the SQLite database. Forgotten Barrow and Tower backgrounds remain pending. No hosted features are enabled.
