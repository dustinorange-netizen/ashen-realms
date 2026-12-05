-- Stage 08.5: add Ring and Necklace slots plus server-authoritative equipment buyback.
-- Rebuild the two slot-constrained tables without changing existing item/equipment IDs.
DROP TRIGGER IF EXISTS character_equipment_owner_insert;
DROP TRIGGER IF EXISTS character_equipment_owner_update;

CREATE TABLE character_items_v10 (
  id TEXT PRIMARY KEY NOT NULL,
  character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE RESTRICT,
  item_id TEXT NOT NULL CHECK(length(item_id) BETWEEN 3 AND 64),
  item_name TEXT NOT NULL CHECK(length(item_name) BETWEEN 1 AND 80),
  slot TEXT NOT NULL CHECK(slot IN ('weapon','helmet','armor','boots','ring','necklace')),
  rarity TEXT NOT NULL CHECK(rarity IN ('common','uncommon','rare','epic','legendary','mythic')),
  source TEXT NOT NULL CHECK(source IN ('camp_store','trial_tower','quest','event')),
  bonuses_json TEXT NOT NULL DEFAULT '{}',
  acquired_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
) STRICT;
INSERT INTO character_items_v10(id,character_id,item_id,item_name,slot,rarity,source,bonuses_json,acquired_at)
SELECT id,character_id,item_id,item_name,slot,rarity,source,bonuses_json,acquired_at FROM character_items;

CREATE TABLE character_equipment_v10 (
  character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE RESTRICT,
  slot TEXT NOT NULL CHECK(slot IN ('weapon','helmet','armor','boots','ring','necklace')),
  item_instance_id TEXT NOT NULL UNIQUE REFERENCES character_items_v10(id) ON DELETE RESTRICT,
  equipped_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY(character_id,slot)
) STRICT;
INSERT INTO character_equipment_v10(character_id,slot,item_instance_id,equipped_at)
SELECT character_id,slot,item_instance_id,equipped_at FROM character_equipment;

DROP TABLE character_equipment;
DROP TABLE character_items;
ALTER TABLE character_items_v10 RENAME TO character_items;
ALTER TABLE character_equipment_v10 RENAME TO character_equipment;

CREATE INDEX character_items_owner ON character_items(character_id, acquired_at DESC);
CREATE INDEX character_items_catalog ON character_items(character_id, item_id);
CREATE TRIGGER character_equipment_owner_insert
BEFORE INSERT ON character_equipment
WHEN NOT EXISTS (
  SELECT 1 FROM character_items i
  WHERE i.id=NEW.item_instance_id AND i.character_id=NEW.character_id AND i.slot=NEW.slot
)
BEGIN
  SELECT RAISE(ABORT,'equipment_item_owner_or_slot_mismatch');
END;
CREATE TRIGGER character_equipment_owner_update
BEFORE UPDATE OF character_id,slot,item_instance_id ON character_equipment
WHEN NOT EXISTS (
  SELECT 1 FROM character_items i
  WHERE i.id=NEW.item_instance_id AND i.character_id=NEW.character_id AND i.slot=NEW.slot
)
BEGIN
  SELECT RAISE(ABORT,'equipment_item_owner_or_slot_mismatch');
END;

CREATE TABLE equipment_buyback (
  id TEXT PRIMARY KEY NOT NULL,
  character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE RESTRICT,
  item_id TEXT NOT NULL CHECK(length(item_id) BETWEEN 3 AND 64),
  item_name TEXT NOT NULL CHECK(length(item_name) BETWEEN 1 AND 80),
  slot TEXT NOT NULL CHECK(slot IN ('weapon','helmet','armor','boots','ring','necklace')),
  rarity TEXT NOT NULL CHECK(rarity IN ('common','uncommon','rare','epic','legendary','mythic')),
  source TEXT NOT NULL CHECK(source IN ('camp_store','trial_tower','quest','event')),
  bonuses_json TEXT NOT NULL DEFAULT '{}',
  sale_price INTEGER NOT NULL CHECK(sale_price >= 0),
  repurchase_price INTEGER NOT NULL CHECK(repurchase_price >= sale_price),
  sold_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
) STRICT;
CREATE INDEX equipment_buyback_owner ON equipment_buyback(character_id,sold_at DESC);
CREATE INDEX equipment_buyback_catalog ON equipment_buyback(character_id,item_id);

INSERT INTO schema_migrations(version) VALUES (10);
