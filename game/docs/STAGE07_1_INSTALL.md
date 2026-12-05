# Stage 07.1 — v0.7.1 installation
Requires v0.7.0 (Stage 07), already installed and approved by the user.

1. Stop the existing server using Ctrl+C. Keep a backup of the entire `game/data` directory outside the repository, with the server stopped.
2. Extract this additive ZIP into the repository root (the folder containing `game`), allowing source and documentation overwrites. Preserve `game/data/`.
3. In PowerShell inside `game`, run `npm.cmd test`. If tests pass, run `npm.cmd start`.
4. Open Chrome at http://127.0.0.1:8787 and press Ctrl+F5. The footer should show 0.7.1.
5. Click Open map above the existing Story Adventure panel. Select a numbered location. Cleared nodes offer Replay encounter; available nodes offer Travel & challenge. Locked nodes can be inspected but not started. While a battle is active or HP is zero, travel is disabled.
6. Select the tower marker. A completed route shows DISCOVERED · FUTURE CONTENT. This does not start a battle or implement the tower. Confirm all five existing cleared locations and your character stats remain intact. Check mobile/narrow width if desired.

No migration, dependencies or database files in this patch; schema remains 5. Do not run `db:init`. To roll back, restore matching v0.7.0 source files from the prior patch, preserving data.
