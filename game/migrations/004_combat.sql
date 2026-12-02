-- Stage 04: persistent combat state and idempotent request receipts.
ALTER TABLE characters ADD COLUMN health INTEGER NOT NULL DEFAULT 0 CHECK(health >= 0);
ALTER TABLE characters ADD COLUMN mana INTEGER NOT NULL DEFAULT 0 CHECK(mana >= 0);

-- Stage 03 displayed full health/mana placeholders. Initialize the new persistent
-- values to each existing character's derived maximum without changing progression.
UPDATE characters
SET health = 50 + (
  CASE class_id
    WHEN 'warrior' THEN 9 WHEN 'mage' THEN 5 WHEN 'ranger' THEN 7
    WHEN 'assassin' THEN 6 WHEN 'necromancer' THEN 7 WHEN 'paladin' THEN 9
  END + (level - 1) * 2
) * 10,
mana = 20 + (
  CASE class_id
    WHEN 'warrior' THEN 3 WHEN 'mage' THEN 12 WHEN 'ranger' THEN 4
    WHEN 'assassin' THEN 3 WHEN 'necromancer' THEN 11 WHEN 'paladin' THEN 7
  END + (level - 1) * 2
) * 8;

CREATE TABLE combat_encounters (
  id TEXT PRIMARY KEY NOT NULL,
  start_request_id TEXT NOT NULL UNIQUE,
  character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE RESTRICT,
  enemy_id TEXT NOT NULL CHECK(enemy_id IN ('ash_wolf','mire_slime','hollow_bandit','thorn_stalker','grave_warden')),
  enemy_name TEXT NOT NULL,
  enemy_level INTEGER NOT NULL CHECK(enemy_level BETWEEN 1 AND 100),
  enemy_health INTEGER NOT NULL CHECK(enemy_health >= 0),
  enemy_max_health INTEGER NOT NULL CHECK(enemy_max_health > 0),
  enemy_attack INTEGER NOT NULL CHECK(enemy_attack >= 0),
  enemy_defense INTEGER NOT NULL CHECK(enemy_defense >= 0),
  enemy_evasion REAL NOT NULL CHECK(enemy_evasion BETWEEN 0 AND 0.5),
  xp_reward INTEGER NOT NULL CHECK(xp_reward >= 0),
  gold_reward INTEGER NOT NULL CHECK(gold_reward >= 0),
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','victory','defeat','fled')),
  turn INTEGER NOT NULL DEFAULT 0 CHECK(turn >= 0),
  last_events TEXT NOT NULL DEFAULT '[]',
  started_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at TEXT
) STRICT;
CREATE UNIQUE INDEX one_active_encounter_per_character
  ON combat_encounters(character_id) WHERE status = 'active';
CREATE INDEX combat_encounters_character_time
  ON combat_encounters(character_id, started_at DESC);

CREATE TABLE combat_request_receipts (
  request_id TEXT PRIMARY KEY NOT NULL,
  account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE RESTRICT,
  payload_hash TEXT NOT NULL CHECK(length(payload_hash) = 64),
  status_code INTEGER NOT NULL CHECK(status_code BETWEEN 200 AND 299),
  response_json TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
) STRICT;
CREATE INDEX combat_receipts_created_at ON combat_request_receipts(created_at);
INSERT INTO schema_migrations(version) VALUES (4);
