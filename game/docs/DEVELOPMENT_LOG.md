# Development log (append-only)

## 2026-12-01 â€” Stage 01 v0.1.0
- Created read-only local Node HTTP server bound to 127.0.0.1:8787, explicit Host/Origin checks, restrictive response headers, exact asset allowlist and no request-body processing.
- Created migration 001, transactional migration application, foreign keys, strict typing, nonnegative progression/currency and unique character names (SQLite ASCII case-insensitivity only).
- Created dark responsive placeholder landing page and database health indicator. No premium artwork yet; no gameplay.
- Added 14 automated tests and ran 9 separate local HTTP smoke checks, all passed on Linux Node 22.16.0. Windows and Cloudflare checks pending.
- No cloud deployment, external packages, or chargeable resources provisioned. Actual account billing not inspected.

## 2026-12-01 - Home Computer Verification
- Stage 01 v0.1.0 installed successfully.
- Automated tests: 14 passed, 0 failed.
- Database schema 1 initialized.
- Local browser preview verified.
- Git commit blocked by missing author identity.

## 2026-12-02 - Work Computer Verification
- Node.js v26.14.0 installed.
- npm v11.21.3 installed.
- Git v2.56.1 installed.
- GitHub repository cloned successfully.
- Original Stage 01 package restored.
- Automated tests: 14 passed, 0 failed.
- Database schema 1 initialized.
- Local database excluded from Git.
- Git author identity configured.
- Stage 01 verified on both computers.
- Account security and GitHub push pending.
- Next milestone: Stage 02 Authentication.
- No public deployment or paid services.

## 2026-12-02 - Stage 02 Windows Verification
- Version: 0.2.0
- Baseline Git commit: 9743e30
- Work PC automated tests: 24 passed, 0 failed.
- Development HTTP checks: 12 passed.
- Database schema 2 initialized.
- Test player registration and login verified.
- Browser refresh, logout and re-login verified.
- Stage 02 local verification: PASS.
- Production authentication security remains pending.
- No public deployment or paid services.
- Next stage: Character creation and classes.

## 2026-12-02 — Stage 03 Windows Verification
- Version 0.3.0 installed.
- Character migration schema 3 initialized.
- Local server startup verified.
- Existing account and Dusahri Assassin preserved.
- Windows automated test result: 35 passed, pending confirmation.
- Stage 03 GitHub commit pending.
- Next milestone: Stage 04 Combat Engine.


## 2026-12-02 — Stage 03 Windows Commit Confirmation
- User screenshot confirms Stage 03 automated tests: 35 passed, 0 failed.
- Stage 03 commit: d531c9f — "Stage 03: Verified character creation and persistence".
- Push to origin/main completed; local HEAD and origin/main both show d531c9f.
- Stage 03 source, migration and handoff logs are committed. Local SQLite database remains excluded from Git.

## 2026-12-02 — Stage 04 v0.4.0 Candidate Built
- Built against the exact Stage 03 source ZIP supplied in this conversation.
- Added migration 004 for persistent health/mana, combat encounters and idempotent request receipts.
- Added server-authoritative turn-based combat, five starter enemies, six class abilities, attacks, enemy retaliation, critical/evasion rolls, flee, XP/gold rewards, leveling, defeat and recovery.
- Added combat controls and event feedback to the local browser UI.
- Automated verification on Node.js 22.16.0: 52 passed, 0 failed.
- Live HTTP smoke: 7/7 checks passed (health, registration, login, character creation, encounter start, combat action and persisted encounter readback).
- Windows installation, existing local database migration and manual browser combat verification pending.
- No player database, credentials, Cloudflare resources or paid services included or created.
