-- Transaction managed by openDatabase. Preserve every existing encounter and receipt.
CREATE TABLE combat_encounters_v6 (
  id TEXT PRIMARY KEY NOT NULL,
  start_request_id TEXT NOT NULL UNIQUE,
  character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE RESTRICT,
  enemy_id TEXT NOT NULL,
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
,
  route_node INTEGER DEFAULT NULL CHECK (
  route_node IS NULL OR (route_node = 1 AND enemy_id = 'ash_wolf') OR
  (route_node = 2 AND enemy_id = 'mire_slime') OR (route_node = 3 AND enemy_id = 'hollow_bandit') OR
  (route_node = 4 AND enemy_id = 'thorn_stalker') OR (route_node = 5 AND enemy_id = 'grave_warden')
),
  area_id TEXT DEFAULT NULL,
  CHECK(CASE WHEN (area_id IS NULL AND enemy_id IN ('ash_wolf','mire_slime','hollow_bandit','thorn_stalker','grave_warden')) OR
    (area_id = 'blackened_treeline' AND route_node IS NULL AND enemy_id IN ('cinderback_boar','emberwing_harrier','blackbark_husk','briarhorn_stag','dreadmaw_bear')) OR
    (area_id = 'drowned_hollow' AND route_node IS NULL AND enemy_id IN ('fen_leech','rotspore_crawler','drowned_revenant','bogscale_basilisk','mirehide_behemoth')) OR
    (area_id = 'fallen_ruins' AND route_node IS NULL AND enemy_id IN ('ruin_skulker','ironbound_marauder','ashen_crossbowman','hexbound_sentry','ruinblade_captain')) OR
    (area_id = 'briars_and_bone' AND route_node IS NULL AND enemy_id IN ('needlewing_moth','bramble_gnasher','vinebound_horror','thornback_mantis','briarheart_colossus')) OR
    (area_id = 'forgotten_barrow' AND route_node IS NULL AND enemy_id IN ('barrow_wraith','crypt_scarab','bonebound_archer','sepulcher_knight','pale_castellan')) THEN 1 ELSE 0 END)
) STRICT;
INSERT INTO combat_encounters_v6 (id,start_request_id,character_id,enemy_id,enemy_name,enemy_level,enemy_health,enemy_max_health,enemy_attack,enemy_defense,enemy_evasion,xp_reward,gold_reward,status,turn,last_events,started_at,updated_at,completed_at,route_node) SELECT id,start_request_id,character_id,enemy_id,enemy_name,enemy_level,enemy_health,enemy_max_health,enemy_attack,enemy_defense,enemy_evasion,xp_reward,gold_reward,status,turn,last_events,started_at,updated_at,completed_at,route_node FROM combat_encounters;
DROP TABLE combat_encounters;
ALTER TABLE combat_encounters_v6 RENAME TO combat_encounters;
CREATE UNIQUE INDEX one_active_encounter_per_character ON combat_encounters(character_id) WHERE status='active';
CREATE INDEX combat_encounters_character_time ON combat_encounters(character_id,started_at DESC);
CREATE INDEX route_victories ON combat_encounters(character_id,route_node) WHERE status='victory' AND route_node IS NOT NULL;
CREATE INDEX area_victories ON combat_encounters(character_id,area_id,enemy_id) WHERE status='victory' AND area_id IS NOT NULL;
INSERT INTO schema_migrations(version) VALUES (6);
