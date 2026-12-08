import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const app=read('public/app.js'),css=read('public/style.css'),server=read('src/server.mjs'),combat=read('src/combat.mjs'),equipment=read('src/equipment.mjs');
test('Stage 08.5 preserves the original four gear slots and adds Ring and Necklace without wings or aura',()=>{
 assert.deepEqual([...equipment.matchAll(/id:'(weapon|helmet|armor|boots|ring|necklace)'/g)].map(x=>x[1]),['weapon','helmet','armor','boots','ring','necklace']);
 assert.doesNotMatch(equipment,/id:'(?:wings|aura)'/);
 assert.match(app,/function renderCampHub/);assert.match(app,/renderSidebarEquipment/);assert.match(app,/General Store/);assert.match(app,/pack:'Inventory'/);
 assert.match(app,/section\.append\(renderCampHub\(panel,data,state.destination,redraw\)\)/);assert.match(css,/\.sidebar-equipment-grid/);assert.match(css,/\.camp-item-grid/);
});
test('Stage 08 camp shop sells only common generic gear; Trial Tower gear is explicitly reserved',()=>{
 assert.equal((equipment.match(/rarity:'common'/g)||[]).length,6);
 assert.match(equipment,/Six common starter items are available at camp/);
 assert.match(app,/Camp Buyback/);
 assert.match(read('migrations/007_equipment.sql'),/trial_tower/);
});
test('Stage 08 equipment effects feed server-authoritative combat and cannot be client supplied',()=>{
 assert.match(combat,/savedCharacterView\(db,row\)/);assert.match(read('src/characters.mjs'),/characterView\(row,equipmentBonusesForCharacter\(db,row.id\),equippedTitleForCharacter\(db,row\),skillSnapshot\(db,row\)\.bonuses,equippedRelicForCharacter\(db,row\),earnedAdvancement\(db,row\)\)/);assert.match(combat,/stats\.weaponPower/);assert.match(combat,/stats\.defense/);
 assert.match(server,/createEquipment\(db\)/);assert.match(server,/\/api\/equipment\/buy/);assert.match(server,/\/api\/equipment\/equip/);
 assert.match(app,/postEquipment\('\/api\/equipment\/buy'/);assert.match(app,/postEquipment\('\/api\/equipment\/equip'/);
});
test('Stage 08 migration is additive, version 007 and preserves the prior six migrations',()=>{
 const migrations=readdirSync(new URL('../migrations/',import.meta.url)).filter(x=>x.endsWith('.sql')).sort();
 assert.deepEqual(migrations,['001_foundation.sql','002_auth.sql','003_characters.sql','004_combat.sql','005_route.sql','006_expanded_areas.sql','007_equipment.sql','008_trial_tower.sql','009_hunt_contracts.sql','010_accessories_buyback.sql','011_hollow_sanctum.sql','012_blacksmith.sql','013_consumables.sql','014_frostveil_pass.sql','015_fair_play.sql','016_journal.sql','017_milestones.sql','018_skills.sql','019_ability_cooldowns.sql','020_daily_contracts.sql','021_weekly_contracts.sql','022_relics.sql','023_companions.sql','024_companion_bonds.sql','025_equipment_sockets.sql','026_shattered_glacier.sql','027_winter_citadel.sql','028_ascension_quest.sql','029_ascension_guardian.sql','030_class_advancement.sql','031_frostbound_spire.sql','032_ascendant_bastion.sql','033_gem_inventory.sql','034_gemstone_vault.sql','035_ranked_sockets.sql','036_daily_vault_mail.sql','037_ember_throne.sql','038_winter_sovereign_reward.sql','039_weekly_chronicle.sql','040_astral_citadel.sql','041_eternal_summit.sql','042_ashen_fissures.sql','043_obsidian_descent.sql','044_abyssal_gate.sql','045_demon_trials.sql','046_equipment_star_ascension.sql']);
 const sql=read('migrations/007_equipment.sql');assert.match(sql,/INSERT INTO schema_migrations\(version\) VALUES \(7\)/);
 assert.match(sql,/character_items/);assert.match(sql,/character_equipment/);assert.match(sql,/equipment_request_receipts/);
 assert.match(sql,/character_equipment_owner_insert/);assert.match(sql,/character_equipment_owner_update/);
});
