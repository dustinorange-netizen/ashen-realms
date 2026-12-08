-- Loose gems only. Existing socketed gems and equipment are untouched.
CREATE TABLE character_gems (
 character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
 gem_id TEXT NOT NULL CHECK(gem_id IN ('ember_ruby','ward_jade','frost_sapphire','vital_amethyst','war_topaz','swift_amber')),
 stars INTEGER NOT NULL CHECK(typeof(stars)='integer' AND stars BETWEEN 1 AND 5),
 quantity INTEGER NOT NULL CHECK(typeof(quantity)='integer' AND quantity BETWEEN 1 AND 1000000),
 PRIMARY KEY(character_id,gem_id,stars)
);
INSERT INTO schema_migrations(version) VALUES (33);
