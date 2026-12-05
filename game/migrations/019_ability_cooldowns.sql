-- Stage 09.5e.5: server-authoritative per-encounter turn cooldowns.
CREATE TABLE encounter_ability_cooldowns (
  encounter_id TEXT NOT NULL REFERENCES combat_encounters(id) ON DELETE CASCADE,
  ability_id TEXT NOT NULL,
  ready_turn INTEGER NOT NULL CHECK(ready_turn >= 0),
  PRIMARY KEY(encounter_id, ability_id)
) STRICT;
INSERT INTO schema_migrations(version) VALUES (19);
