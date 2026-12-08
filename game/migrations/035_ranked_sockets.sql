-- Preserve historical item and buyback rows; ranked gems have exclusive per-item ownership.
CREATE TABLE ranked_item_gems (
 item_id TEXT PRIMARY KEY REFERENCES character_items(id) ON DELETE CASCADE,
 gem_id TEXT NOT NULL CHECK(gem_id IN ('ember_ruby','ward_jade','frost_sapphire','vital_amethyst','war_topaz','swift_amber')),
 stars INTEGER NOT NULL CHECK(typeof(stars)='integer' AND stars BETWEEN 1 AND 5)
);
CREATE TRIGGER ranked_item_gems_valid_insert BEFORE INSERT ON ranked_item_gems
WHEN NOT EXISTS (SELECT 1 FROM character_items i WHERE i.id=NEW.item_id AND i.enhancement_level>=3 AND i.gem_id IS NULL AND
 ((i.slot='weapon' AND NEW.gem_id='ember_ruby') OR (i.slot='armor' AND NEW.gem_id='ward_jade') OR
 (i.slot='helmet' AND NEW.gem_id='frost_sapphire') OR (i.slot='necklace' AND NEW.gem_id='vital_amethyst') OR
 (i.slot='ring' AND NEW.gem_id='war_topaz') OR (i.slot='boots' AND NEW.gem_id='swift_amber')))
BEGIN SELECT RAISE(ABORT,'invalid ranked socket'); END;
CREATE TRIGGER ranked_item_gems_no_update BEFORE UPDATE ON ranked_item_gems
BEGIN SELECT RAISE(ABORT,'replace ranked socket transactionally'); END;
CREATE TRIGGER ranked_item_gems_item_consistency BEFORE UPDATE OF gem_id,slot,enhancement_level ON character_items
WHEN EXISTS(SELECT 1 FROM ranked_item_gems g WHERE g.item_id=OLD.id) AND
 (NEW.gem_id IS NOT NULL OR NEW.slot<>OLD.slot OR NEW.enhancement_level<3)
BEGIN SELECT RAISE(ABORT,'ranked socket conflict'); END;
CREATE TABLE ranked_buyback_gems (
 item_id TEXT PRIMARY KEY REFERENCES equipment_buyback(id) ON DELETE CASCADE,
 gem_id TEXT NOT NULL CHECK(gem_id IN ('ember_ruby','ward_jade','frost_sapphire','vital_amethyst','war_topaz','swift_amber')),
 stars INTEGER NOT NULL CHECK(typeof(stars)='integer' AND stars BETWEEN 1 AND 5)
);
CREATE TRIGGER ranked_buyback_gems_valid_insert BEFORE INSERT ON ranked_buyback_gems
WHEN NOT EXISTS (SELECT 1 FROM equipment_buyback i WHERE i.id=NEW.item_id AND i.enhancement_level>=3 AND i.gem_id IS NULL AND
 ((i.slot='weapon' AND NEW.gem_id='ember_ruby') OR (i.slot='armor' AND NEW.gem_id='ward_jade') OR
 (i.slot='helmet' AND NEW.gem_id='frost_sapphire') OR (i.slot='necklace' AND NEW.gem_id='vital_amethyst') OR
 (i.slot='ring' AND NEW.gem_id='war_topaz') OR (i.slot='boots' AND NEW.gem_id='swift_amber')))
BEGIN SELECT RAISE(ABORT,'invalid ranked socket'); END;
CREATE TRIGGER ranked_buyback_gems_no_update BEFORE UPDATE ON ranked_buyback_gems
BEGIN SELECT RAISE(ABORT,'replace ranked socket transactionally'); END;
CREATE TRIGGER ranked_buyback_gems_item_consistency BEFORE UPDATE OF gem_id,slot,enhancement_level ON equipment_buyback
WHEN EXISTS(SELECT 1 FROM ranked_buyback_gems g WHERE g.item_id=OLD.id) AND
 (NEW.gem_id IS NOT NULL OR NEW.slot<>OLD.slot OR NEW.enhancement_level<3)
BEGIN SELECT RAISE(ABORT,'ranked socket conflict'); END;
INSERT INTO schema_migrations(version) VALUES (35);
