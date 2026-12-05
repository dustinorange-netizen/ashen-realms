CREATE TABLE character_milestones (
  character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  encounter_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  payload_json TEXT NOT NULL CHECK(json_valid(payload_json)),
  PRIMARY KEY(character_id,encounter_id)
) STRICT;
CREATE INDEX character_milestone_recent ON character_milestones(character_id,created_at DESC);
INSERT INTO schema_migrations(version) VALUES (17);
