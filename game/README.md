# Ashen Realms — Stage 01: Secure Foundation

Local development prototype v0.1.0. Requires Node.js 22.13+ (Node 26 on the target PC). No third-party dependencies, accounts, cloud credentials or public deployment. Node 22 may print an experimental SQLite warning.

From this `game` directory on Windows PowerShell:

```powershell
npm.cmd test
npm.cmd run db:init
npm.cmd start
```

Open http://127.0.0.1:8787/ (not localhost). Stop with Ctrl+C. Local data is created under `data/` and ignored by Git. Never upload local database files or secrets. If port 8787 is busy, stop the conflicting process only if you know what it is; do not open firewall ports.

The only API is GET /api/health. No public account creation, authentication, combat, items, multiplayer, or economy actions exist yet. This is not a playable game or a public-ready security implementation. The level cap and tables are provisional. Node's built-in SQLite is a local development choice; Cloudflare Workers/D1 needs a different server/database adapter and its own integration tests. See docs for development records and next gates.

## Stage 02 (v0.2.0) local account candidate
Stop Stage 01 before upgrading. Keep the local database and back it up while the server is stopped. `npm test`, `npm run db:init`, `npm start`. Visit http://127.0.0.1:8787/ and register a disposable local username and unique test password, sign in, reload, sign out. Schema 002 is additive. Never use real passwords or deploy this local authentication implementation publicly. See docs/STAGE02.md for limits and remaining gates.

## Stage 03 (v0.3.0) character foundation
Schema 003 adds class identity without replacing accounts or character progression. The authenticated roster supports six classes and three creation slots per account. Class/level determine attributes; health and mana are full placeholders until combat. No XP grants, combat, inventory or public access. See docs/STAGE03.md. Stop the server before backing up the database and applying migrations.
