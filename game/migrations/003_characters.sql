-- Preserve existing character rows; legacy rows use the Warrior baseline.
ALTER TABLE characters ADD COLUMN class_id TEXT NOT NULL DEFAULT 'warrior'
  CHECK(class_id IN ('warrior','mage','ranger','assassin','necromancer','paladin'));
INSERT INTO schema_migrations(version) VALUES (3);
