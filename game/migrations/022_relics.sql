CREATE TABLE character_relics (
 character_id TEXT PRIMARY KEY NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
 relic_id TEXT NOT NULL CHECK(relic_id IN ('ashglass_shard','warden_seal','spire_heart'))
) STRICT;
INSERT INTO schema_migrations(version) VALUES (22);
