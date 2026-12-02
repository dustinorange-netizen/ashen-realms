# Ashen Realms â€” append-only chat handoff

## 2026-12-01 | Stage 01 v0.1.0 candidate
- Goal: free-to-play browser RPG, desktop/mobile, original fantasy art, server-authoritative progression, no pay-to-win, no paid services without approval.
- User created Cloudflare and GitHub accounts. Screenshot confirmed Node v26.14.0, npm 11.21.3, Git 2.56.1.windows.1; local repository clone succeeded, main tracking origin/main, clean tree. Repository: dustinorange-netizen/ashen-realms. Local path: $HOME/Development/ashen-realms.
- Privacy and 2FA not yet independently verified. No credentials requested or generated. No deployment or cloud DB created in this stage.
- Stage 01 candidate lives in repo game/; preserve existing root README and .gitignore. Node HTTP + SQLite local adapter, Web Request/Response handler, read-only health endpoint, initial account and character schema, local preview. No external dependencies.
- Verification in build environment: Node 22.16.0; 14/14 automated tests and 9/9 live HTTP checks passed. Windows Node 26 run and browser preview still pending; no Cloudflare compatibility/integration test yet.
- Next: user extracts candidate, runs tests and local preview, verifies private repo and 2FA, then commits only reviewed game files. Stage 02: authentication design/provider decision, session and ownership enforcement tests; later implement server-authoritative combat and economy ledger. Do not deploy or enable remote bindings before explicit review.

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
