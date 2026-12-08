CREATE TABLE character_companions (
 character_id TEXT PRIMARY KEY NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
 companion_id TEXT NOT NULL CHECK(companion_id IN ('ember_fox','moonveil_moth','mossback_tortoise'))
) STRICT;
INSERT INTO schema_migrations(version) VALUES (23);
