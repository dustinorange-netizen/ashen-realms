-- Stage 09.1: Blacksmith enhancement levels persist on owned items and camp buyback.
-- Existing item bonuses remain unchanged; enhancement starts at level 0 for all legacy items.
ALTER TABLE character_items ADD COLUMN enhancement_level INTEGER NOT NULL DEFAULT 0 CHECK(enhancement_level BETWEEN 0 AND 15);
ALTER TABLE equipment_buyback ADD COLUMN enhancement_level INTEGER NOT NULL DEFAULT 0 CHECK(enhancement_level BETWEEN 0 AND 15);

INSERT INTO schema_migrations(version) VALUES (12);
