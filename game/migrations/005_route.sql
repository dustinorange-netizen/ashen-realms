-- Add campaign provenance to encounters; existing encounters remain hunts.
ALTER TABLE combat_encounters ADD COLUMN route_node INTEGER DEFAULT NULL CHECK (
  route_node IS NULL OR (route_node = 1 AND enemy_id = 'ash_wolf') OR
  (route_node = 2 AND enemy_id = 'mire_slime') OR (route_node = 3 AND enemy_id = 'hollow_bandit') OR
  (route_node = 4 AND enemy_id = 'thorn_stalker') OR (route_node = 5 AND enemy_id = 'grave_warden')
);
CREATE INDEX route_victories ON combat_encounters(character_id,route_node) WHERE status='victory' AND route_node IS NOT NULL;
INSERT INTO schema_migrations(version) VALUES (5);
