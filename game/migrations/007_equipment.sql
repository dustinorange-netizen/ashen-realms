-- Stage 08: four-slot equipment and Ashen Camp general store.
-- Existing characters, encounters, progression, sessions and receipts are preserved.
CREATE TABLE character_items (
  id TEXT PRIMARY KEY NOT NULL,
  character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE RESTRICT,
  item_id TEXT NOT NULL CHECK(length(item_id) BETWEEN 3 AND 64),
  item_name TEXT NOT NULL CHECK(length(item_name) BETWEEN 1 AND 80),
  slot TEXT NOT NULL CHECK(slot IN ('weapon','helmet','armor','boots')),
  rarity TEXT NOT NULL CHECK(rarity IN ('common','uncommon','rare','epic','legendary')),
  source TEXT NOT NULL CHECK(source IN ('camp_store','trial_tower','quest','event')),
  bonuses_json TEXT NOT NULL DEFAULT '{}',
  acquired_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
) STRICT;
CREATE INDEX character_items_owner ON character_items(character_id, acquired_at DESC);
CREATE INDEX character_items_catalog ON character_items(character_id, item_id);

CREATE TABLE character_equipment (
  character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE RESTRICT,
  slot TEXT NOT NULL CHECK(slot IN ('weapon','helmet','armor','boots')),
  item_instance_id TEXT NOT NULL UNIQUE REFERENCES character_items(id) ON DELETE RESTRICT,
  equipped_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY(character_id,slot)
) STRICT;

CREATE TABLE equipment_request_receipts (
  request_id TEXT PRIMARY KEY NOT NULL,
  account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE RESTRICT,
  payload_hash TEXT NOT NULL CHECK(length(payload_hash)=64),
  status_code INTEGER NOT NULL CHECK(status_code BETWEEN 200 AND 299),
  response_json TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
) STRICT;
CREATE INDEX equipment_receipts_created ON equipment_request_receipts(created_at);

INSERT INTO schema_migrations(version) VALUES (7);

-- The equipped item must belong to the same character and match the destination slot.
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
