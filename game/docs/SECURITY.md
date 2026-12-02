# Security boundary and release gates

Stage 01 is local-only and read-only. Local HTTP is intentionally used only on loopback; production requires HTTPS. The browser is untrusted. Future identity, ownership checks, cooldowns, RNG, item grants, gold and XP mutations must be server-controlled. Use parameterized queries and atomic database operations, idempotency keys, unique item IDs and an auditable economy ledger. Do not treat Origin checks as authentication. Local filesystem access by the machine owner is outside this prototype's threat model.

Before public release: review account authentication, secure sessions and CSRF, per-resource authorization, rate limits, abuse controls, concurrency, replay and duplication tests, content moderation if chat exists, recovery exercises, secret management, dependency/security review and Cloudflare integration. Do not claim security guarantees based on this preliminary test suite.

Architecture choice: Node built-in HTTP and SQLite for zero-dependency local proof. Web-standard handler can be adapted to Workers; D1 migration and transactions must be verified against D1 rather than assumed compatible. Do not copy production data into the repository.

References: https://developers.cloudflare.com/workers/local-development/local-data/ and https://developers.cloudflare.com/workers/wrangler/configuration/ .
