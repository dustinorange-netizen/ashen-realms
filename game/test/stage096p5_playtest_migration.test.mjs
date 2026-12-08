import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {openDatabase} from '../src/db.mjs';
import {towerFloors,towerFloorRewards,towerSnapshot,grantTowerFloorReward} from '../src/tower.mjs';
import {frontierRewards} from '../src/frontier.mjs';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
function insertFloor(db,id,f,status='victory') {db.prepare(`INSERT INTO combat_encounters(id,start_request_id,character_id,enemy_id,enemy_name,enemy_level,enemy_health,enemy_max_health,enemy_attack,enemy_defense,enemy_evasion,xp_reward,gold_reward,status,turn,tower_floor) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(id+'-'+f.floor,id+'-start-'+f.floor,id,f.id,f.name,f.level,status==='active'?f.health:0,f.health,f.attack,f.defense,f.evasion,f.xp,f.gold,status,1,f.floor);}
const seed=db=>db.exec("INSERT INTO accounts(id) VALUES ('a'); INSERT INTO characters(id,account_id,name,class_id,level,health,mana) VALUES ('hero','a','Hero','assassin',42,500,100);");
test('Cumulative schema 30 to 35 playtest migration preserves hero roster, accounts, advancement, contracts, gear, legacy sockets and active combat across repeated opens',()=>{
 const dir=mkdtempSync(join(tmpdir(),'spire-')),file=join(dir,'save.sqlite');let db;
 try{db=new DatabaseSync(file);db.exec('PRAGMA foreign_keys=ON');for(const f of readdirSync(new URL('../migrations/',import.meta.url)).filter(f=>f.endsWith('.sql')&&Number(f.slice(0,3))<=30).sort())db.exec(read('migrations/'+f));seed(db);for(const f of towerFloors.slice(0,25))insertFloor(db,'hero',f);db.exec("UPDATE combat_encounters SET status='active',enemy_health=20 WHERE tower_floor=25; INSERT INTO encounter_potion_usage VALUES ('hero-25',1); INSERT INTO encounter_ability_cooldowns VALUES ('hero-25','shadow_strike',7);");
 db.prepare('INSERT INTO character_items(id,character_id,item_id,item_name,slot,rarity,source,bonuses_json,enhancement_level) VALUES (?,?,?,?,?,?,?,?,?)').run('boots','hero','frontier_rimeclad_striders','Rimeclad Striders','boots','epic','quest',JSON.stringify({dexterity:10,vitality:1,defense:4}),5);
 db.exec(`INSERT INTO credentials(account_id,username,salt,password_hash) VALUES ('a','playtestuser','${'0'.repeat(32)}','${'0'.repeat(128)}');
 INSERT INTO characters(id,account_id,name,class_id,level,health,mana) VALUES ('alt','a','AltHero','mage',50,600,200);
 INSERT INTO character_ascension_quests(character_id,base_class_id) VALUES ('alt','mage'); INSERT INTO character_class_advancements(character_id) VALUES ('alt');
 INSERT INTO character_skills VALUES ('hero','assassin_0_0',3);
 INSERT INTO daily_quest_claims VALUES ('hero','2026-12-06','victories'); INSERT INTO weekly_quest_claims VALUES ('hero','2026-11-30','weekly_victories');
 INSERT INTO character_titles VALUES ('hero','first_blood'); INSERT INTO character_relics VALUES ('hero','ashglass_shard'); INSERT INTO character_companions VALUES ('hero','ember_fox'); INSERT INTO companion_bonds VALUES ('hero','ember_fox',12);
 INSERT INTO character_items(id,character_id,item_id,item_name,slot,rarity,source,bonuses_json,enhancement_level,gem_id) VALUES ('legacy','hero','camp_iron_weapon','Iron','weapon','common','camp_store','{"weaponPower":5}',3,'ember_ruby');`);
 db.prepare('INSERT INTO character_equipment(character_id,slot,item_instance_id) VALUES (?,?,?)').run('hero','boots','boots');
 db.prepare('INSERT INTO equipment_buyback(id,character_id,item_id,item_name,slot,rarity,source,bonuses_json,enhancement_level,sale_price,repurchase_price) VALUES (?,?,?,?,?,?,?,?,?,?,?)').run('helm','hero','frontier_ironfrost_helm','Ironfrost Helm','helmet','epic','quest',JSON.stringify({vitality:11,intelligence:1,defense:5}),5,200,900);
 const snap=()=>['accounts','credentials','characters','combat_encounters','encounter_potion_usage','encounter_ability_cooldowns','character_equipment','character_ascension_quests','character_class_advancements','character_skills','daily_quest_claims','weekly_quest_claims','character_titles','character_relics','character_companions','companion_bonds'].map(t=>db.prepare('SELECT * FROM '+t+' ORDER BY 1').all());const before=snap();db.close();
 for(let n=0;n<2;n++){db=openDatabase(file);assert.deepEqual(snap(),before);assert.equal(db.prepare('SELECT max(version) v FROM schema_migrations').get().v,46);assert.equal(db.prepare("SELECT gem_id FROM character_items WHERE id='legacy'").get().gem_id,'ember_ruby');for(const table of ['character_gems','gemstone_vault_clears','ranked_item_gems','ranked_buyback_gems'])assert.equal(db.prepare('SELECT count(*) n FROM '+table).get().n,0);const b=db.prepare("SELECT * FROM character_items WHERE id='boots'").get();assert.deepEqual(JSON.parse(b.bonuses_json),{dexterity:12,vitality:4,defense:4});assert.equal(b.enhancement_level,5);const h=db.prepare("SELECT * FROM equipment_buyback WHERE id='helm'").get();assert.deepEqual(JSON.parse(h.bonuses_json),{vitality:12,intelligence:3,defense:5});assert.equal(h.enhancement_level,5);assert.equal(h.repurchase_price,900);assert.equal(h.sale_price,200);assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');db.close();}
 }finally{try{db?.close();}catch{}rmSync(dir,{recursive:true,force:true});}
});
