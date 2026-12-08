CREATE TABLE companion_bonds (
 character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
 companion_id TEXT NOT NULL CHECK(companion_id IN ('ember_fox','moonveil_moth','mossback_tortoise')),
 wins INTEGER NOT NULL CHECK(wins BETWEEN 1 AND 60),
 PRIMARY KEY(character_id,companion_id)
) STRICT;
INSERT INTO schema_migrations(version) VALUES (24);
