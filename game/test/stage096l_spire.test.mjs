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
test('Schema 30 save upgrades preserve Tower history, active battle, cooldowns, potions and existing enhanced gear; tuning applies once',()=>{
 const dir=mkdtempSync(join(tmpdir(),'spire-')),file=join(dir,'save.sqlite');let db;
 try{db=new DatabaseSync(file);db.exec('PRAGMA foreign_keys=ON');for(const f of readdirSync(new URL('../migrations/',import.meta.url)).filter(f=>f.endsWith('.sql')&&Number(f.slice(0,3))<=30).sort())db.exec(read('migrations/'+f));seed(db);for(const f of towerFloors.slice(0,25))insertFloor(db,'hero',f);db.exec("UPDATE combat_encounters SET status='active',enemy_health=20 WHERE tower_floor=25; INSERT INTO encounter_potion_usage VALUES ('hero-25',1); INSERT INTO encounter_ability_cooldowns VALUES ('hero-25','shadow_strike',7);");
 db.prepare('INSERT INTO character_items(id,character_id,item_id,item_name,slot,rarity,source,bonuses_json,enhancement_level) VALUES (?,?,?,?,?,?,?,?,?)').run('boots','hero','frontier_rimeclad_striders','Rimeclad Striders','boots','epic','quest',JSON.stringify({dexterity:10,vitality:1,defense:4}),5);
 db.prepare('INSERT INTO character_equipment(character_id,slot,item_instance_id) VALUES (?,?,?)').run('hero','boots','boots');
 db.prepare('INSERT INTO equipment_buyback(id,character_id,item_id,item_name,slot,rarity,source,bonuses_json,enhancement_level,sale_price,repurchase_price) VALUES (?,?,?,?,?,?,?,?,?,?,?)').run('helm','hero','frontier_ironfrost_helm','Ironfrost Helm','helmet','epic','quest',JSON.stringify({vitality:11,intelligence:1,defense:5}),5,200,900);
 const snap=()=>['characters','combat_encounters','encounter_potion_usage','encounter_ability_cooldowns','character_equipment'].map(t=>db.prepare('SELECT * FROM '+t+' ORDER BY 1').all());const before=snap();db.close();
 for(let n=0;n<2;n++){db=openDatabase(file);assert.deepEqual(snap(),before);const b=db.prepare("SELECT * FROM character_items WHERE id='boots'").get();assert.deepEqual(JSON.parse(b.bonuses_json),{dexterity:12,vitality:4,defense:4});assert.equal(b.enhancement_level,5);const h=db.prepare("SELECT * FROM equipment_buyback WHERE id='helm'").get();assert.deepEqual(JSON.parse(h.bonuses_json),{vitality:12,intelligence:3,defense:5});assert.equal(h.enhancement_level,5);assert.equal(h.repurchase_price,900);assert.equal(h.sale_price,200);assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');db.close();}
 }finally{try{db?.close();}catch{}rmSync(dir,{recursive:true,force:true});}
});
test('Frostbound Spire progression has no class or level gate; exact provenance and first-clear rewards enforced',()=>{
 const db=openDatabase(':memory:');try{seed(db);for(const f of towerFloors.slice(0,25))insertFloor(db,'hero',f);const snapshot=()=>towerSnapshot(db,'hero',{tower:{eligible:true,discovered:true}});assert.equal(snapshot().nextFloor,26);assert.equal(snapshot().chapter,3);assert.equal(snapshot().total,50);
 for(const f of towerFloors.slice(25,30)){assert.equal(snapshot().nextFloor,f.floor);assert.equal(snapshot().floors[f.floor-1].status,'available');assert.throws(()=>insertFloor(db,'hero',{...f,id:'tower_hollow_sovereign'}));const earned=grantTowerFloorReward(db,'hero',f.floor);assert.equal(earned?.itemId,towerFloorRewards[f.floor]?.itemId);insertFloor(db,'hero',f);assert.equal(grantTowerFloorReward(db,'hero',f.floor),null);assert.equal(snapshot().floors[f.floor-1].xp,0);assert.match(read('public/art/mob-'+f.id+'-placeholder.svg'),/TEMPORARY ART/);assert.ok(read('src/server.mjs').includes('/art/mob-'+f.id+'-placeholder.svg'));}
 assert.equal(snapshot().nextFloor,31);assert.equal(snapshot().highestCleared,30);assert.equal(db.prepare('SELECT count(*) n FROM character_items').get().n,2);db.exec('DELETE FROM character_items');assert.equal(grantTowerFloorReward(db,'hero',28),null);assert.equal(grantTowerFloorReward(db,'hero',30),null);
 }finally{db.close();}
});
test('New reward stats beat earlier comparable items at equal enhancements',()=>{assert.deepEqual(frontierRewards.rimeclad_giant.bonuses,{dexterity:7,vitality:3,defense:4});assert.deepEqual(frontierRewards.ironfrost_colossus.bonuses,{vitality:7,intelligence:2,defense:5});for(const [next,prev] of [[28,15],[30,12]])for(const [k,v] of Object.entries(towerFloorRewards[prev].bonuses))assert.ok(towerFloorRewards[next].bonuses[k]>=v);});
