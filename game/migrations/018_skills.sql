CREATE TABLE character_skills (
  character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  skill_id TEXT NOT NULL,
  rank INTEGER NOT NULL CHECK(rank BETWEEN 1 AND 5),
  PRIMARY KEY(character_id,skill_id)
) STRICT;
INSERT INTO schema_migrations(version) VALUES (18);
