-- Additive upgrade; existing items start at zero equipment stars.
ALTER TABLE character_items ADD COLUMN ascension_stars INTEGER NOT NULL DEFAULT 0 CHECK(typeof(ascension_stars)='integer' AND ascension_stars BETWEEN 0 AND 5);
ALTER TABLE equipment_buyback ADD COLUMN ascension_stars INTEGER NOT NULL DEFAULT 0 CHECK(typeof(ascension_stars)='integer' AND ascension_stars BETWEEN 0 AND 5);
-- Historical item ID is intentionally not a foreign key: sale and buyback replace IDs.
CREATE TABLE equipment_star_debits (
 request_id TEXT PRIMARY KEY,
 character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
 item_instance_id TEXT NOT NULL,
 from_rank INTEGER NOT NULL CHECK(from_rank BETWEEN 0 AND 4),
 to_rank INTEGER NOT NULL CHECK(to_rank=from_rank+1),
 shards INTEGER NOT NULL CHECK(shards=CASE to_rank WHEN 1 THEN 5 WHEN 2 THEN 10 WHEN 3 THEN 18 WHEN 4 THEN 28 WHEN 5 THEN 40 END),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
) STRICT;
CREATE INDEX equipment_star_debits_character ON equipment_star_debits(character_id);
INSERT INTO schema_migrations(version) VALUES (46);
