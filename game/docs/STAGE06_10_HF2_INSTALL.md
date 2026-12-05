# Stage 06.10 HF2 — Install

1. Close the local Ashen Realms browser tab (the server may remain running, but restarting it is not required for test-only files).
2. Extract this ZIP into the repository root: `Development\ashen-realms` — the folder that contains `game`.
3. Allow the two files under `game\test` and the documentation files to merge/overwrite.
4. Open PowerShell in `Development\ashen-realms\game`.
5. Run:

```powershell
npm.cmd test
```

This is a test/documentation-only overlay. It does not touch game runtime files or the local SQLite database. Do not run `db:init`, delete `game\data`, or reset your character.
