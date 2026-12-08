import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const app=read('public/app.js'),css=read('public/style.css'),html=read('public/index.html');

test('six-slot loadout is visible below the character stats in the left profile',()=>{
 assert.match(app,/function renderSidebarEquipment\(panel,data\)/);
 assert.match(app,/const profile=panel\.closest\('\.hero-card'\)\?\.querySelector\('\.hero-profile'\)/);
 assert.match(app,/for\(const slot of data\.equipment\.equipped\)/);
 assert.match(app,/renderSidebarEquipment\(panel,data\)/);
 assert.match(app,/Manage gear in Ashen Camp/);
 assert.match(css,/\.sidebar-equipment-grid\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
 assert.match(css,/\.sidebar-equipment-slot\.is-equipped/);
});

test('defeat screen offers free emergency recovery without requiring the player to open Camp',()=>{
 assert.match(app,/if\(e\.status==='defeat'&&c\.stats\.health<=0\)/);
 assert.match(app,/Free recovery restores 50% of maximum Health and Mana\. No Gold is charged\./);
 assert.match(app,/Recover now · Free/);
 assert.match(app,/postCombat\('\/api\/combat\/recover'/);
 assert.match(app,/Use the free emergency recovery below to return with half Health and Mana\./);
 assert.match(css,/\.defeat-recovery\{/);
});


test('recovered characters no longer display a fallen pose or dead-state message',()=>{
 assert.match(app,/const recoveredFromDefeat=e\?\.status==='defeat'&&c\.stats\.health>0/);
 assert.match(app,/recoveredFromDefeat\?'RECOVERED'/);
 assert.match(app,/recoveredFromDefeat\?'You have recovered'/);
 assert.match(app,/recoveredFromDefeat\?'idle'/);
});

test('free emergency recovery remains available in Camp and uses the existing server endpoint',()=>{
 assert.match(app,/Emergency Recovery/);
 assert.match(app,/Emergency Recovery · Free \(50% HP \/ MP\)/);
 assert.match(app,/postCombat\('\/api\/combat\/recover'/);
});

test('Stage 08.5 schema 9 to 10 migration remains present in the current build',()=>{
 const migrations=readdirSync(new URL('../migrations/',import.meta.url)).filter(x=>x.endsWith('.sql')).sort();
 assert.deepEqual(migrations,['001_foundation.sql','002_auth.sql','003_characters.sql','004_combat.sql','005_route.sql','006_expanded_areas.sql','007_equipment.sql','008_trial_tower.sql','009_hunt_contracts.sql','010_accessories_buyback.sql','011_hollow_sanctum.sql','012_blacksmith.sql','013_consumables.sql','014_frostveil_pass.sql','015_fair_play.sql','016_journal.sql','017_milestones.sql','018_skills.sql','019_ability_cooldowns.sql','020_daily_contracts.sql','021_weekly_contracts.sql','022_relics.sql','023_companions.sql','024_companion_bonds.sql','025_equipment_sockets.sql','026_shattered_glacier.sql','027_winter_citadel.sql','028_ascension_quest.sql','029_ascension_guardian.sql','030_class_advancement.sql','031_frostbound_spire.sql','032_ascendant_bastion.sql','033_gem_inventory.sql','034_gemstone_vault.sql','035_ranked_sockets.sql','036_daily_vault_mail.sql','037_ember_throne.sql','038_winter_sovereign_reward.sql','039_weekly_chronicle.sql','040_astral_citadel.sql','041_eternal_summit.sql','042_ashen_fissures.sql','043_obsidian_descent.sql','044_abyssal_gate.sql','045_demon_trials.sql','046_equipment_star_ascension.sql']);
 assert.match(html,/LOCAL BUILD 0\.9\./);
 assert.match(JSON.parse(read('package.json')).version,/^0\.9\./);
 assert.match(read('migrations/010_accessories_buyback.sql'),/equipment_buyback/);
});
