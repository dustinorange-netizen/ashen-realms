# Stage 03 candidate — 2026-12-02

- Baseline: original Stage 01 archive and Stage 02 patch reconstructed locally. Work PC Stage 02 tests 24/24 and signed-in screen confirmed; user reports everything saved. Exact Stage 02 commit hash and account security settings not independently observed. Existing append-only logs intentionally not replaced by the patch.
- v0.3.0: six classes, account-owned character roster, three provisional slots per account, globally unique case-insensitive names, server-only initial level/XP/gold and derived attributes, additive schema 003. Existing characters retain level, XP and gold and receive a Warrior class default. Existing credentials and sessions retained.
- Attributes derive from saved class and level; health and mana display full values until combat exists. XP thresholds and growth are provisional; no XP grants, actual leveling, damage, inventory, class abilities or character deletion yet. No character selection for combat yet.
- Security: shared session validation, post-body session recheck, strict mutation origin and JSON validation, bounded bodies, exact allowed input keys, transactional slot/name checks and parameterized queries. No Cloudflare integration or public deployment.
- Linux Node 22.16.0: 35/35 automated tests (24 prior tests plus 11 character/migration tests). 19/19 live HTTP checks passed against loopback server (registration, login, character creation, account isolation, duplicate names, forged gold, logout, re-login and private file denial). Windows verification and manual browser checks pending. Keep SQLite databases and credentials out of Git. Production auth, security and D1 adaptation remain pending.
- Next: stop server; apply patch to clean v0.2.0 repo; test; back up local DB while stopped; migrate; sign in with existing test account; create character; refresh and sign out/in; verify persistence. Append dated verification to DEVELOPMENT_LOG.md and CHAT_HANDOFF.md before reviewing and committing. Stage 04: server-authoritative combat, enemy catalog, XP awards and leveling.

## Windows verification and commit — 2026-12-02
- User screenshot confirms 35 automated tests passed with zero failures.
- Stage 03 committed as d531c9f and pushed successfully to origin/main.
- Local and remote main were synchronized at d531c9f.
- Existing local SQLite database remained excluded from Git.
