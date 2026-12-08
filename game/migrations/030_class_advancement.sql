CREATE TABLE character_class_advancements (
 character_id TEXT PRIMARY KEY NOT NULL REFERENCES character_ascension_quests(character_id) ON DELETE CASCADE,
 advanced_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
) STRICT;
INSERT INTO schema_migrations(version) VALUES (30);
