ALTER TABLE character_items ADD COLUMN gem_id TEXT CHECK(gem_id IS NULL OR (enhancement_level>=3 AND ((slot='weapon' AND gem_id='ember_ruby') OR (slot='armor' AND gem_id='ward_jade'))));
ALTER TABLE equipment_buyback ADD COLUMN gem_id TEXT CHECK(gem_id IS NULL OR (enhancement_level>=3 AND ((slot='weapon' AND gem_id='ember_ruby') OR (slot='armor' AND gem_id='ward_jade'))));
INSERT INTO schema_migrations(version) VALUES (25);
