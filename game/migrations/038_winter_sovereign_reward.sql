-- Award the replacement reward to established Winter Crown victors exactly once.
-- Legacy armor, sockets, buyback, equipment and progression are intentionally untouched.
INSERT INTO character_items(id,character_id,item_id,item_name,slot,rarity,source,bonuses_json)
SELECT lower(hex(randomblob(16))),c.id,'frontier_winter_sovereign_signet','Winter Sovereign’s Signet','ring','legendary','quest','{"dexterity":8,"intelligence":5,"vitality":3}'
FROM characters c WHERE EXISTS (SELECT 1 FROM combat_encounters e WHERE e.character_id=c.id AND e.area_id='winter_citadel' AND e.enemy_id='winter_crown' AND e.status='victory')
AND NOT EXISTS (SELECT 1 FROM character_items i WHERE i.character_id=c.id AND i.item_id='frontier_winter_sovereign_signet')
AND NOT EXISTS (SELECT 1 FROM equipment_buyback i WHERE i.character_id=c.id AND i.item_id='frontier_winter_sovereign_signet');
INSERT INTO schema_migrations(version) VALUES (38);
