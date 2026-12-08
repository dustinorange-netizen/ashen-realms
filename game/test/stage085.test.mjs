import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openDatabase} from '../src/db.mjs';
import {equipmentSlots,campStoreItems,equipmentSaleQuote} from '../src/equipment.mjs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');

test('schema 9 to 10 migration preserves existing character, gear, equipment, encounter history and receipts',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ashen-stage085-migrate-')),path=join(dir,'legacy.sqlite');
 try{
  let db=new DatabaseSync(path);
  for(const file of ['001_foundation.sql','002_auth.sql','003_characters.sql','004_combat.sql','005_route.sql','006_expanded_areas.sql','007_equipment.sql','008_trial_tower.sql','009_hunt_contracts.sql'])
   db.exec(readFileSync(new URL('../migrations/'+file,import.meta.url),'utf8'));
  db.exec("INSERT INTO accounts(id) VALUES ('legacy'); INSERT INTO characters(id,account_id,name,class_id,level,xp,gold,health,mana) VALUES ('hero','legacy','Dusahri','assassin',15,454,893,220,138)");
  db.exec("INSERT INTO character_items(id,character_id,item_id,item_name,slot,rarity,source,bonuses_json) VALUES ('weapon','hero','tower_ashglass_edge','Ashglass Edge','weapon','uncommon','trial_tower','{\"weaponPower\":3}')");
  db.exec("INSERT INTO character_equipment(character_id,slot,item_instance_id) VALUES ('hero','weapon','weapon')");
  db.exec("INSERT INTO combat_encounters(id,start_request_id,character_id,enemy_id,enemy_name,enemy_level,enemy_health,enemy_max_health,enemy_attack,enemy_defense,enemy_evasion,xp_reward,gold_reward,status,turn,last_events,route_node,area_id,tower_floor,hunt_id) VALUES ('fight','request','hero','ash_wolf','Ash Wolf',1,10,44,8,1,0.08,34,11,'victory',1,'[]',1,NULL,NULL,NULL)");
  db.exec("INSERT INTO equipment_request_receipts(request_id,account_id,payload_hash,status_code,response_json) VALUES ('receipt','legacy',printf('%064d',0),200,'{}')");
  db.close();db=openDatabase(path);
  assert.equal(db.prepare('SELECT max(version) AS v FROM schema_migrations').get().v,46);
  assert.deepEqual({...db.prepare("SELECT name,level,xp,gold,health,mana FROM characters WHERE id='hero'").get()},
   {name:'Dusahri',level:15,xp:454,gold:893,health:220,mana:138});
  assert.equal(db.prepare("SELECT count(*) AS n FROM character_items WHERE id='weapon' AND slot='weapon' AND rarity='uncommon'").get().n,1);
  assert.equal(db.prepare("SELECT count(*) AS n FROM character_equipment WHERE character_id='hero' AND slot='weapon' AND item_instance_id='weapon'").get().n,1);
  assert.equal(db.prepare("SELECT status FROM combat_encounters WHERE id='fight'").get().status,'victory');
  assert.equal(db.prepare("SELECT count(*) AS n FROM equipment_request_receipts WHERE request_id='receipt'").get().n,1);
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');db.close();
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('six equipment slots and rarity palette are explicit and no extra cosmetic slots are introduced',()=>{
 assert.deepEqual(equipmentSlots.map(x=>x.id),['weapon','helmet','armor','boots','ring','necklace']);
 assert.deepEqual(campStoreItems.map(x=>x.slot),['weapon','helmet','armor','boots','ring','necklace']);
 assert.ok(campStoreItems.every(x=>x.rarity==='common'));
 assert.doesNotMatch(read('src/equipment.mjs'),/id:'(?:wings|aura|pet)'/);
 const css=read('public/style.css');
 for(const rarity of ['common','uncommon','rare','epic','legendary','mythic'])assert.match(css,new RegExp(`\\.rarity-${rarity}`));
});

test('equipment sell quote is server-calculated and repurchase is deliberately more expensive',()=>{
 const common=equipmentSaleQuote({slot:'ring',rarity:'common',bonuses_json:'{"dexterity":1}'});
 const epic=equipmentSaleQuote({slot:'boots',rarity:'epic',bonuses_json:'{"dexterity":3,"vitality":2}'});
 assert.ok(common.salePrice>0);assert.ok(common.repurchasePrice>common.salePrice*4-1);
 assert.ok(epic.salePrice>common.salePrice);assert.ok(epic.repurchasePrice>epic.salePrice*4-1);
});

test('Introduction uses original starter creature artwork and Tower marker coordinates match the illustrated tower',()=>{
 const app=read('public/app.js'),css=read('public/style.css'),server=read('src/server.mjs');
 const intro=app.slice(app.indexOf('function renderRoute'),app.indexOf('function renderCampServices'));
 assert.match(intro,/original creature artwork/);
 assert.match(intro,/const introArt=enemyCardArtPath\(n.enemyId\)/);
 assert.match(intro,/image\(introArt,[^;]*battleEnemyFallbacks\[n.enemyId\]/);
 assert.match(css,/\.map-marker-tower \{ left:48%; top:21\.4%; \}/);
 assert.match(server,/\/api\/equipment\/sell/);assert.match(server,/\/api\/equipment\/repurchase/);
 assert.match(app,/postEquipment\('\/api\/equipment\/sell'/);assert.match(app,/postEquipment\('\/api\/equipment\/repurchase'/);
});

test('local-only build records online World Boss, weekly leaderboard, Diamonds and pet companions as future hosted features',()=>{
 const vision=read('docs/GAME_VISION.md');
 assert.match(vision,/World Boss/);assert.match(vision,/Players Online/);assert.match(vision,/Diamonds/);assert.match(vision,/pet|sidekick/i);
});
