-- Account-scoped bounded fair-play state; no existing rows rewritten.
CREATE TABLE account_fair_play (
 account_id TEXT PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
 last_action_ms INTEGER NOT NULL DEFAULT -1,
 last_repeat_ms INTEGER NOT NULL DEFAULT -1,
 repeat_ms INTEGER NOT NULL DEFAULT 0,
 repeat_count INTEGER NOT NULL DEFAULT 0,
 threshold_ms INTEGER NOT NULL,
 challenge_json TEXT,
 retry_after_ms INTEGER NOT NULL DEFAULT 0,
 checks_passed INTEGER NOT NULL DEFAULT 0,
 checks_failed INTEGER NOT NULL DEFAULT 0
) STRICT;
INSERT INTO schema_migrations(version) VALUES (15);
