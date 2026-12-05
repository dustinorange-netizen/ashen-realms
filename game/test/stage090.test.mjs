import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openDatabase} from '../src/db.mjs';
import {towerFloors,towerChapters,towerFloorRewards,towerSnapshot,grantTowerFloorReward} from '../src/tower.mjs';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const eligible={tower:{discovered:true,eligible:true}};
function insertFloor(db,f,status='victory'){
 db.prepare(`INSERT INTO combat_encounters(id,start_request_id,character_id,enemy_id,enemy_name,enemy_level,enemy_health,enemy_max_health,enemy_attack,enemy_defense,enemy_evasion,xp_reward,gold_reward,status,turn,last_events,tower_floor) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run('floor-'+f.floor,'request-'+f.floor,'hero',f.id,f.name,f.level,status==='victory'?0:17,f.health,f.attack,f.defense,f.evasion,f.xp,f.gold,status,3,'["historical event"]',f.floor);
}
test('schema 10 → 11 preserves all saved rows including old victories, active battle, hunt, receipts, equipped gear and buyback',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ashen-stage090-')),path=join(dir,'legacy.sqlite');let db;
 try{
  db=new DatabaseSync(path);db.exec('PRAGMA foreign_keys=ON');
  for(const f of readdirSync(new URL('../migrations/',import.meta.url)).filter(f=>/^0(?:0[1-9]|10)_.*\.sql$/.test(f)).sort())db.exec(read('migrations/'+f));
  db.exec(`INSERT INTO accounts(id) VALUES ('legacy'); INSERT INTO characters(id,account_id,name,class_id,level,xp,gold,health,mana) VALUES ('hero','legacy','OldHero','assassin',16,457,930,230,145);
   INSERT INTO credentials(account_id,username,salt,password_hash) VALUES ('legacy','legacyuser',printf('%032d',0),printf('%0128d',0));
   INSERT INTO sessions(token_hash,account_id,expires_at) VALUES (printf('%064d',0),'legacy',1900000000000);
   INSERT INTO character_items(id,character_id,item_id,item_name,slot,rarity,source,bonuses_json) VALUES ('gear','hero','tower_reward_floor_03_ashglass_edge','Ashglass Edge','weapon','uncommon','trial_tower','{"weaponPower":3}');
   INSERT INTO character_equipment(character_id,slot,item_instance_id) VALUES ('hero','weapon','gear');
   INSERT INTO equipment_buyback(id,character_id,item_id,item_name,slot,rarity,source,bonuses_json,sale_price,repurchase_price) VALUES ('sold','hero','tower_reward_floor_10_ascendant_striders','Ascendant Striders','boots','epic','trial_tower','{"dexterity":3,"vitality":2}',100,450);
   INSERT INTO combat_request_receipts(request_id,account_id,payload_hash,status_code,response_json) VALUES ('combat-receipt','legacy',printf('%064d',0),200,'{"saved":true}');
   INSERT INTO equipment_request_receipts(request_id,account_id,payload_hash,status_code,response_json) VALUES ('equipment-receipt','legacy',printf('%064d',0),200,'{"saved":true}');`);
  for(const f of towerFloors.slice(0,10))insertFloor(db,f);
  db.exec(`INSERT INTO combat_encounters(id,start_request_id,character_id,enemy_id,enemy_name,enemy_level,enemy_health,enemy_max_health,enemy_attack,enemy_defense,enemy_evasion,xp_reward,gold_reward,status,turn,last_events,hunt_id) VALUES ('active-hunt','hunt-request','hero','briarhorn_stag','Briarhorn Stag',7,25,100,10,3,0.1,30,20,'active',2,'["hunt in progress"]','contract_briarhorn_stag')`);
  const tables=['accounts','characters','credentials','sessions','character_items','character_equipment','equipment_buyback','combat_request_receipts','equipment_request_receipts','combat_encounters'];
  const normalize=(table,rows)=>rows.map(row=>{
    if(table==='character_items'&&!Object.hasOwn(row,'enhancement_level'))return Object.assign(Object.create(null),row,{enhancement_level:0});
    if(table==='equipment_buyback'&&!Object.hasOwn(row,'enhancement_level'))return Object.assign(Object.create(null),row,{enhancement_level:0});
    return row;
  });
  const snapshot=()=>Object.fromEntries(tables.map(t=>[t,normalize(t,db.prepare(`SELECT * FROM ${t} ORDER BY rowid`).all())]));
  const before=snapshot();db.close();db=openDatabase(path);
  assert.equal(db.prepare('SELECT max(version) AS v FROM schema_migrations').get().v,17);
  assert.deepEqual(snapshot(),before);
  const state=towerSnapshot(db,'hero',eligible);assert.equal(state.highestCleared,10);assert.equal(state.nextFloor,11);assert.equal(state.chapters[0].completed,10);assert.equal(state.chapters[1].completed,0);
  assert.equal(grantTowerFloorReward(db,'hero',10),null,'sold historical reward remains consumed');
  assert.throws(()=>db.exec("UPDATE combat_encounters SET enemy_id='tower_hollow_sentry' WHERE id='floor-10'"));
  assert.throws(()=>db.exec("UPDATE combat_encounters SET tower_floor=11 WHERE id='active-hunt'"));
  assert.throws(()=>db.exec("UPDATE combat_encounters SET tower_floor=26 WHERE id='floor-10'"));
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
  db.close();db=openDatabase(path);assert.deepEqual(snapshot(),before);
 }finally{try{db?.close()}catch{}rmSync(dir,{recursive:true,force:true});}
});
test('Hollow Sanctum chapter, reward slots and local temporary artwork are complete',()=>{
 assert.deepEqual(towerChapters.map(c=>[c.first,c.last]),[[1,10],[11,25]]);
 const next=towerFloors.slice(10);assert.equal(next.length,15);assert.equal(new Set(next.map(f=>f.id)).size,15);
 assert.deepEqual(next.filter(f=>f.role==='elite').map(f=>f.floor),[15,20,24]);assert.equal(next.at(-1).role,'boss');
 const rewards=Object.entries(towerFloorRewards).filter(([f])=>Number(f)>10).map(([,r])=>r);
 assert.deepEqual(rewards.map(r=>r.slot).sort(),['armor','boots','helmet','necklace','ring','weapon']);
 const server=read('src/server.mjs'),app=read('public/app.js');
 for(const f of next){const asset=`mob-${f.id}-placeholder.svg`;assert.match(read('public/art/'+asset),/TEMPORARY ART/);assert.ok(server.includes('/art/'+asset));assert.ok(app.includes(f.id));}
 assert.match(app,/for\(const chapter of t.chapters\)/);assert.match(app,/t\.floors\.filter\(f=>f\.floor>=chapter\.first&&f\.floor<=chapter\.last\)/);
});
