# Stage 04 candidate — 2026-12-02

## Scope delivered

Stage 04 builds on the supplied and user-verified Stage 03 source. It adds a local single-player, turn-based combat loop; it does not yet implement MMO networking or public deployment.

- Five server-defined starter enemies: Ash Wolf, Mire Slime, Hollow Bandit, Thorn Stalker and Grave Warden.
- Basic attacks, enemy retaliation, critical hits, hit/evasion chances and flee attempts.
- One server-defined special ability for each existing class: Shieldbreaker, Arcane Bolt, Piercing Shot, Shadow Strike, Soul Drain and Radiant Smite.
- Persistent character health and mana.
- Server-authoritative XP and gold rewards, level-ups and derived attribute growth.
- Defeat and Ashen Camp recovery (50% maximum health and mana).
- Browser combat controls, encounter health meters and event feedback.
- Additive migration 004; existing account, session, character identity, class, level, XP and gold rows are retained. Existing characters receive full derived health/mana on migration.

## Security and integrity controls

- Every combat read/write requires a valid existing session and character ownership.
- Client input is limited to character/encounter IDs, action choice, ability ID, expected turn and a UUID request ID. Damage, enemy stats, RNG, XP, gold, levels, health and mana changes are server-controlled.
- All mutations use parameterized SQL and SQLite write transactions.
- One active encounter per character is enforced by a partial unique index.
- Expected-turn checks reject stale or parallel actions.
- Request receipts make start/action/recovery requests idempotent; replays return the original result, and reusing an ID with a different payload is rejected.
- Body size, JSON content type and exact same-origin checks remain in force.

## Verification in build environment

- Runtime: Node.js 22.16.0.
- Automated suite: 52 passed, 0 failed, 0 skipped.
- Live HTTP smoke on the local server: 7/7 checks passed (health, registration, login, character creation, encounter start, combat action and persisted encounter readback).
- Coverage includes legacy schema migration, health/mana initialization, all six class abilities, account isolation, encounter persistence, turn validation, request replay, reward idempotency, level progression, defeat/recovery, malformed input, body limits and origin checks.
- Windows installation and browser gameplay verification are pending.
- No local player database or credentials are included in the patch.
- No Cloudflare resources, public deployment or paid services were created.

## Explicitly not included

- Real-time or multi-player networking, chat, guilds, trading or leaderboards.
- Inventory, equipment, item drops, crafting or loot tables.
- Final character/monster illustrations, animation, maps or sound.
- Production identity, account recovery, email verification, distributed rate limiting, D1 adapter or Cloudflare deployment.
- Independent security audit or production-readiness claim.

## Next

Install the patch on the Windows development computer, back up the local SQLite database with the server stopped, run tests and initialize schema 004, then verify the existing account and Dusahri Assassin still appear with full starting health/mana. Test a starter encounter in the browser before committing Stage 04.
