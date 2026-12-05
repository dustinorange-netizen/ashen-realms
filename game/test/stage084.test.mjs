import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {readFileSync, mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {openDatabase} from '../src/db.mjs';
import {createAuth} from '../src/auth.mjs';
import {createCharacters} from '../src/characters.mjs';
import {createCombat} from '../src/combat.mjs';
import {createEquipment} from '../src/equipment.mjs';
import {expandedAreas} from '../src/expanded-areas.mjs';
import {huntContracts} from '../src/hunts.mjs';
import {handle} from '../src/app.mjs';

const origin='http://127.0.0.1:8787',now=1700000000000;
const hash=t=>createHash('sha256').update(t).digest('hex');
const rid=()=>randomUUID();
async function fixture(fn){
 const db=openDatabase(':memory:'),token='c'.repeat(64);
 db.prepare('INSERT INTO accounts(id) VALUES (?)').run('stage084');
 db.prepare('INSERT INTO credentials(account_id,username,salt,password_hash) VALUES (?,?,?,?)').run('stage084','stage084user','0'.repeat(32),'0'.repeat(128));
 db.prepare('INSERT INTO sessions(token_hash,account_id,expires_at) VALUES (?,?,?)').run(hash(token),'stage084',now+60000);
 const clock=()=>now,auth=createAuth(db,{clock}),characters=createCharacters(db,{clock});
 const combat=createCombat(db,{clock,rng:()=>0.5,expandedEnabled:true}),equipment=createEquipment(db,{clock});
 const call=(path,body,opts={})=>{
  const method=opts.method??(body===undefined?'GET':'POST');
  const headers={cookie:'ashen_session='+token,...(body===undefined?{}:{origin,'content-type':'application/json'}),...opts.headers};
  return handle(new Request(origin+path,{method,headers,...(body===undefined?{}:{body:JSON.stringify(body)})}),
   {origin,auth,characters,combat,equipment,health:()=>true,assets:{}});
 };
 try{await fn({db,call});}finally{db.close();}
}
async function makeCharacter(call){
 const r=await call('/api/characters',{name:'Stage084Hero',classId:'assassin'});
 assert.equal(r.status,201);return (await r.json()).character;
}
async function overview(call,c){
 const r=await call('/api/combat?characterId='+c.id,undefined);
 assert.equal(r.status,200);return r.json();
}
async function winEncounter(db,call,c,encounter){
 db.prepare('UPDATE combat_encounters SET enemy_health=1 WHERE id=?').run(encounter.id);
 const r=await call('/api/combat/action',{characterId:c.id,encounterId:encounter.id,expectedTurn:0,action:'attack',requestId:rid()});
 assert.equal(r.status,200,await r.clone().text());return r.json();
}
async function completePrologue(db,call,c){
 db.prepare('UPDATE characters SET level=30,health=5000,mana=3000 WHERE id=?').run(c.id);
 for(let routeNode=1;routeNode<=5;routeNode++){
  const start=await call('/api/combat/start',{characterId:c.id,routeNode,requestId:rid()});
  assert.equal(start.status,201,await start.clone().text());
  await winEncounter(db,call,c,(await start.json()).encounter);
 }
}

test('Hunt Contracts are a separate optional roster, unlock by reached region, and never advance map progression',()=>fixture(async({db,call})=>{
 const c=await makeCharacter(call);
 await completePrologue(db,call,c);
 let state=await overview(call,c);
 assert.equal(state.route.completed,5);
 assert.deepEqual(state.hunts.map(h=>h.status),['available','locked','locked','locked','locked']);
 assert.deepEqual(huntContracts.map(h=>h.enemyId),['briarhorn_stag','drowned_revenant','ironbound_marauder','bramble_gnasher','bonebound_archer']);
 assert.ok(state.hunts.every(h=>!['ash_wolf','mire_slime','hollow_bandit','thorn_stalker','grave_warden'].includes(h.enemyId)));
 const locked=await call('/api/combat/start',{characterId:c.id,huntId:state.hunts[1].id,requestId:rid()});
 assert.equal(locked.status,409);assert.equal((await locked.json()).error,'hunt_locked');
 const start=await call('/api/combat/start',{characterId:c.id,huntId:state.hunts[0].id,requestId:rid()});
 assert.equal(start.status,201,await start.clone().text());
 const encounter=(await start.json()).encounter;
 assert.equal(encounter.enemy.id,'briarhorn_stag');assert.equal(encounter.areaId,null);assert.equal(encounter.routeNode,null);assert.equal(encounter.towerFloor,null);
 const result=await winEncounter(db,call,c,encounter);
 assert.equal(result.encounter.status,'victory');
 state=await overview(call,c);
 assert.equal(state.route.completed,5);
 assert.equal(state.expanded.areas[0].completed,0,'contract victories must not clear the corresponding map encounter');
 assert.equal(state.hunts[0].status,'available','the same bounty remains repeatable');
 const repeat=await call('/api/combat/start',{characterId:c.id,huntId:state.hunts[0].id,requestId:rid()});
 assert.equal(repeat.status,201,'the contract can be accepted again');
}));

test('combat actions preserve the existing view, scroll position and cached battle art',()=>{
 const app=readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 const css=readFileSync(new URL('../public/style.css',import.meta.url),'utf8');
 const post=app.slice(app.indexOf('async function postCombat'),app.indexOf('async function postEquipment'));
 assert.match(post,/const scrollTop=window\.scrollY/);
 assert.match(post,/restoreScrollPosition\(scrollTop\)/);
 assert.doesNotMatch(post,/refreshCharacters\(\)/);
 assert.doesNotMatch(app,/focusEncounterForCharacter/);
 assert.match(app,/const view=document\.createDocumentFragment\(\)/);
 assert.match(app,/panel\.replaceChildren\(view\)/);
 assert.match(app,/if\(!hasExistingView\)panel\.append/);
 assert.doesNotMatch(app,/\?turn=\$\{encodeURIComponent/);
 assert.match(css,/scroll-behavior: auto/);
 assert.match(css,/combat-panel:has\(\.active-battle-layout\) \.vitals\{position:sticky/);
 assert.match(css,/combat-panel:has\(\.active-battle-layout\) \.adventure-hub\{top:/);
 assert.match(css,/\.adventure-tab-panel\{margin-top:15px;animation:none/);
});

test('all eight character stats have expandable explanations matching the combat formulas',()=>{
 const app=readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 const labels=['Health','Mana','Strength','Dexterity','Intelligence','Vitality','Weapon Power','Defense'];
 for(const label of labels){
  assert.ok(app.includes(`['${label}'`),`${label} should have a stat row`);
 }
 assert.match(app,/node\('details',undefined,'stat-help'\)/);
 assert.match(app,/node\('summary','\?'\)/);
 assert.match(app,/stat-tooltip/);
 assert.match(app,/critical-hit chance/);
 assert.match(app,/reduces the damage you take/);
});

test('Tower marker is moved clear of the printed map title and the premium area scenes are used',()=>{
 const css=readFileSync(new URL('../public/style.css',import.meta.url),'utf8');
 const app=readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 assert.match(css,/\.map-marker-tower \{ left:48%; top:21\.4%; \}/);
 assert.match(css,/area-blackened_treeline-premium\.webp/);
 assert.match(css,/area-drowned_hollow-premium\.webp/);
 assert.match(css,/area-fallen_ruins-premium\.webp/);
 assert.match(app,/area-\$\{area\.id\}-premium\.webp/);
});

test('Introduction remains the five-node story route while Repeatable Hunts render the separate contract board',()=>{
 const app=readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 const intro=app.slice(app.indexOf('function renderRoute'),app.indexOf('function renderCampServices'));
 const hunts=app.slice(app.indexOf('function renderRepeatableHunts'),app.indexOf('function renderCampTab'));
 assert.match(intro,/r\.nodes/);
 assert.match(intro,/routeNode:n\.id/);
 assert.match(hunts,/data\.hunts/);
 assert.match(hunts,/huntId:contract\.id/);
 assert.match(hunts,/Hunt Contracts/);
 assert.doesNotMatch(hunts,/data\.enemies/);
});


test('schema 8 to 9 migration preserves characters, gear, active encounters and receipts and adds hunt provenance',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ashen-stage084-migration-')),path=join(dir,'schema8.sqlite');
 try{
  let legacy=new DatabaseSync(path);
  for(let version=1;version<=8;version++){
   const filename=`${String(version).padStart(3,'0')}_${({
    1:'foundation',2:'auth',3:'characters',4:'combat',5:'route',6:'expanded_areas',7:'equipment',8:'trial_tower'
   })[version]}.sql`;
   legacy.exec(readFileSync(new URL('../migrations/'+filename,import.meta.url),'utf8'));
  }
  legacy.prepare('INSERT INTO accounts(id) VALUES (?)').run('migration-account');
  legacy.prepare('INSERT INTO characters(id,account_id,name,class_id,level,xp,gold,health,mana) VALUES (?,?,?,?,?,?,?,?,?)')
   .run('migration-character','migration-account','Saved Hero','assassin',14,242,1784,68,96);
  legacy.prepare(`INSERT INTO character_items(id,character_id,item_id,item_name,slot,rarity,source,bonuses_json)
   VALUES (?,?,?,?,?,?,?,?)`).run('saved-weapon','migration-character','saved_weapon','Ashglass Edge','weapon','rare','camp_store','{"strength":1,"weaponPower":3}');
  legacy.prepare('INSERT INTO character_equipment(character_id,slot,item_instance_id) VALUES (?,?,?)')
   .run('migration-character','weapon','saved-weapon');
  legacy.prepare(`INSERT INTO combat_encounters
   (id,start_request_id,character_id,enemy_id,enemy_name,enemy_level,enemy_health,enemy_max_health,
    enemy_attack,enemy_defense,enemy_evasion,xp_reward,gold_reward,status,turn,last_events,route_node,area_id,tower_floor)
   VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
   .run('saved-active-fight','saved-start-request','migration-character','ash_wolf','Ash Wolf',1,12,44,8,1,.08,34,11,'active',2,'["You strike for 7 damage."]',null,null,null);
  legacy.prepare('INSERT INTO combat_request_receipts(request_id,account_id,payload_hash,status_code,response_json) VALUES (?,?,?,?,?)')
   .run('saved-receipt','migration-account','a'.repeat(64),201,'{"ok":true}');
  legacy.close();

  let db=openDatabase(path);
  assert.equal(db.prepare('SELECT max(version) AS v FROM schema_migrations').get().v,17);
  const character=db.prepare('SELECT name,level,xp,gold,health,mana FROM characters WHERE id=?').get('migration-character');
  assert.deepEqual({...character},{name:'Saved Hero',level:14,xp:242,gold:1784,health:68,mana:96});
  assert.equal(db.prepare('SELECT item_id FROM character_items WHERE id=?').get('saved-weapon').item_id,'saved_weapon');
  assert.equal(db.prepare('SELECT item_instance_id FROM character_equipment WHERE character_id=?').get('migration-character').item_instance_id,'saved-weapon');
  const encounter=db.prepare('SELECT id,status,turn,enemy_id,hunt_id FROM combat_encounters WHERE id=?').get('saved-active-fight');
  assert.deepEqual({...encounter},{id:'saved-active-fight',status:'active',turn:2,enemy_id:'ash_wolf',hunt_id:null});
  assert.equal(db.prepare('SELECT request_id FROM combat_request_receipts WHERE request_id=?').get('saved-receipt').request_id,'saved-receipt');
  db.prepare(`INSERT INTO combat_encounters
   (id,start_request_id,character_id,enemy_id,enemy_name,enemy_level,enemy_health,enemy_max_health,
    enemy_attack,enemy_defense,enemy_evasion,xp_reward,gold_reward,status,turn,last_events,route_node,area_id,tower_floor,hunt_id)
   VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
   .run('new-contract-proof','new-contract-start','migration-character','briarhorn_stag','Briarhorn Stag',5,0,130,17,4,.1,125,52,'victory',1,'[]',null,null,null,'contract_briarhorn_stag');
  assert.equal(db.prepare('SELECT hunt_id FROM combat_encounters WHERE id=?').get('new-contract-proof').hunt_id,'contract_briarhorn_stag');
  assert.throws(()=>db.prepare(`INSERT INTO combat_encounters
   (id,start_request_id,character_id,enemy_id,enemy_name,enemy_level,enemy_health,enemy_max_health,
    enemy_attack,enemy_defense,enemy_evasion,xp_reward,gold_reward,status,turn,last_events,route_node,area_id,tower_floor,hunt_id)
   VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
   .run('bad-contract-proof','bad-contract-start','migration-character','ash_wolf','Ash Wolf',1,0,44,8,1,.08,34,11,'victory',1,'[]',null,null,null,'contract_briarhorn_stag'));
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
  db.close();
  db=openDatabase(path);
  assert.equal(db.prepare('SELECT max(version) AS v FROM schema_migrations').get().v,17);
  assert.equal(db.prepare('SELECT count(*) AS n FROM combat_encounters').get().n,2);
  db.close();
 }finally{rmSync(dir,{recursive:true,force:true});}
});
