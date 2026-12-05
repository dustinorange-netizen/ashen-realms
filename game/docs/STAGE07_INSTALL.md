# Stage 07 — v0.7.0 installation

Requires the v0.6.12 game (including v0.6.11 artwork). Stop the running server with Ctrl+C. Before extracting or starting, copy the entire `game/data` directory to a separate backup location while the server is stopped. Keep this backup outside the repository. Do not delete or replace the original data directory.

Extract the patch into the repository root (the folder containing `game`), allowing source/document files to be overwritten. Open PowerShell inside `game`:

```powershell
npm.cmd test
```

Only if tests pass, run `npm.cmd start`. Startup automatically applies the additive schema 4 → 5 migration in a transaction. Do NOT run `db:init`. Refresh Chrome with Ctrl+F5.

Verify your existing character, level, XP, Gold, HP and MP; then start The Blackened Treeline from the Story Adventure panel. Defeating Ash Wolf through the route unlocks The Drowned Hollow. Repeatable Hunts remain separate and do not unlock route locations. Existing historical fights count as hunts, not retroactive campaign progress. Fleeing or losing does not unlock a location. Verify all five nodes, refresh/restart persistence, and replay a cleared node.

If startup or data verification fails, stop the server and keep both the backup and current database intact; do not continue playing or run initialization. A rollback to v0.6.12 requires restoring both the matching old source and the pre-migration data backup; post-upgrade gameplay would not be included in that backup.
