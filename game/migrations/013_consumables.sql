-- Additive consumable inventory and per-encounter usage; no existing rows modified.
CREATE TABLE character_consumables (
 character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE RESTRICT,
 potion_id TEXT NOT NULL CHECK(potion_id IN ('health','mana')),
 quantity INTEGER NOT NULL CHECK(quantity BETWEEN 0 AND 99),
 PRIMARY KEY(character_id,potion_id)
) STRICT;
CREATE TABLE encounter_potion_usage (
 encounter_id TEXT PRIMARY KEY REFERENCES combat_encounters(id) ON DELETE RESTRICT,
 used INTEGER NOT NULL CHECK(used BETWEEN 1 AND 2)
) STRICT;
INSERT INTO schema_migrations(version) VALUES (13);
