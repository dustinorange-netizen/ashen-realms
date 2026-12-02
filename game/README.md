# Ashen Realms — Stage 04: Combat Engine

Ashen Realms is a private, local-development browser RPG prototype. Stage 04 adds a server-authoritative, turn-based combat loop to the Stage 01–03 account and character foundation. Requires Node.js 22.13+ (the target Windows PC uses Node 26). No third-party runtime dependencies are required.

## Run locally on Windows PowerShell

From the `game` directory:

```powershell
npm.cmd test
npm.cmd run db:init
npm.cmd start
```

Open http://127.0.0.1:8787/. Stop the local server with Ctrl+C. Local data is stored under `data/` and is excluded from Git. Back up the SQLite database while the server is stopped before applying future migrations. Never upload local database files, credentials, or environment secrets.

## Stage 04 gameplay

- Five starter enemies: Ash Wolf, Mire Slime, Hollow Bandit, Thorn Stalker and Grave Warden.
- Turn-based server-calculated basic attacks, enemy retaliation, critical hits and evasion.
- One server-defined ability for each of the six existing classes.
- Persistent character health and mana.
- Server-awarded XP and gold, level progression and derived stat growth.
- Flee, defeat and recovery at the Ashen Camp (50% health and mana).
- One active encounter per character, account ownership checks, expected-turn validation and idempotent request receipts to prevent duplicate turns/rewards.

This is a local single-player gameplay prototype, not yet an MMO. There is no public access, real-time multiplayer, chat, inventory/equipment, item drops, final character/monster artwork or production deployment yet. The browser is untrusted; combat results and rewards are calculated and persisted on the server.

## Stage history

- Stage 01: local Node HTTP foundation and SQLite schema.
- Stage 02: local prototype account registration, login and sessions.
- Stage 03: account-owned character roster, six classes and three character slots.
- Stage 04: turn-based combat, persistent health/mana, XP/gold and leveling.

See `docs/CHAT_HANDOFF.md`, `docs/DEVELOPMENT_LOG.md`, `docs/SECURITY.md` and `docs/STAGE04.md`. Local authentication remains a prototype; do not deploy it or use real passwords.
