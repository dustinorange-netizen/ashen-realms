CREATE TABLE character_ascension_quests (
 character_id TEXT PRIMARY KEY NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
 base_class_id TEXT NOT NULL CHECK(base_class_id IN ('assassin','warrior','mage','ranger','necromancer','paladin')),
 accepted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
) STRICT;
INSERT INTO schema_migrations(version) VALUES (28);
