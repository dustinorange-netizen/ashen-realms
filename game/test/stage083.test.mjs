import {classAbility} from '../src/progression.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openDatabase} from '../src/db.mjs';
import {createAuth} from '../src/auth.mjs';
import {createCharacters} from '../src/characters.mjs';
import {createCombat} from '../src/combat.mjs';
import {createEquipment,campStoreItems} from '../src/equipment.mjs';
import {expandedAreas} from '../src/expanded-areas.mjs';
import {towerFloors,towerFloorRewards} from '../src/tower.mjs';
import {handle} from '../src/app.mjs';

const origin='http://127.0.0.1:8787',now=1700000000000;
const hash=t=>createHash('sha256').update(t).digest('hex');
const rid=()=>randomUUID();
function seed(db,id,token){
 db.prepare('INSERT INTO accounts(id) VALUES (?)').run(id);
 db.prepare('INSERT INTO credentials(account_id,username,salt,password_hash) VALUES (?,?,?,?)').run(id,id+'user','0'.repeat(32),'0'.repeat(128));
 db.prepare('INSERT INTO sessions(token_hash,account_id,expires_at) VALUES (?,?,?)').run(hash(token),id,now+60000);
}
async function fixture(fn){
 const db=openDatabase(':memory:'),token='a'.repeat(64),other='b'.repeat(64);
 seed(db,'alpha',token);seed(db,'bravo',other);
 const clock=()=>now,auth=createAuth(db,{clock}),characters=createCharacters(db,{clock});
 const combat=createCombat(db,{clock,rng:()=>0.5,expandedEnabled:true}),equipment=createEquipment(db,{clock});
 const call=(path,body,session=token,opts={})=>{
  const method=opts.method??(body===undefined?'GET':'POST');
  const headers={...(session?{cookie:'ashen_session='+session}:{}),...(body===undefined?{}:{origin,'content-type':'application/json'}),...opts.headers};
  return handle(new Request(origin+path,{method,headers,...(body===undefined?{}:{body:JSON.stringify(body)})}),
   {origin,auth,characters,combat,equipment,health:()=>true,assets:{}});
 };
 try{await fn({db,call,token,other});}finally{db.close();}
}
async function makeCharacter(call,name='TowerHero',classId='assassin',session){
 const r=await call('/api/characters',{name,classId},session);assert.equal(r.status,201);return (await r.json()).character;
}
async function overview(call,c,session){const r=await call('/api/combat?characterId='+c.id,undefined,session);assert.equal(r.status,200);return r.json();}
async function winEncounter(db,call,c,encounter,session){
 db.prepare('UPDATE combat_encounters SET enemy_health=1 WHERE id=?').run(encounter.id);
 const r=await call('/api/combat/action',{characterId:c.id,encounterId:encounter.id,expectedTurn:0,action:'attack',requestId:rid()},session);
 assert.equal(r.status,200,await r.clone().text());
 return r.json();
}
async function completePrologue(db,call,c,session){
 db.prepare('UPDATE characters SET level=30,health=5000,mana=3000 WHERE id=?').run(c.id);
 for(let routeNode=1;routeNode<=5;routeNode++){
  const start=await call('/api/combat/start',{characterId:c.id,routeNode,requestId:rid()},session);
  assert.equal(start.status,201,await start.clone().text());
  await winEncounter(db,call,c,(await start.json()).encounter,session);
 }
}
async function clearArea(db,call,c,area,session){
 for(const enemy of area.enemies){
  db.prepare('UPDATE characters SET health=5000,mana=3000 WHERE id=?').run(c.id);
  const start=await call('/api/combat/start',{characterId:c.id,areaId:area.id,enemyId:enemy.id,requestId:rid()},session);
  assert.equal(start.status,201,await start.clone().text());
  const result=await winEncounter(db,call,c,(await start.json()).encounter,session);
  assert.equal(result.encounter.status,'victory');
 }
}

test('expanded-area monsters unlock strictly one at a time; guardian remains fifth',()=>fixture(async({db,call})=>{
 const c=await makeCharacter(call,'SequenceHero');await completePrologue(db,call,c);
 const area=expandedAreas[0];
 let state=(await overview(call,c)).expanded.areas[0];
 assert.deepEqual(state.enemies.map(x=>x.status),['available','locked','locked','locked','locked']);
 const second=await call('/api/combat/start',{characterId:c.id,areaId:area.id,enemyId:area.enemies[1].id,requestId:rid()});
 assert.equal(second.status,409);assert.equal((await second.json()).error,'area_locked');
 for(let i=0;i<4;i++){
  const start=await call('/api/combat/start',{characterId:c.id,areaId:area.id,enemyId:area.enemies[i].id,requestId:rid()});
  assert.equal(start.status,201);
  await winEncounter(db,call,c,(await start.json()).encounter);
  state=(await overview(call,c)).expanded.areas[0];
  assert.equal(state.enemies[i].status,'cleared');
  if(i<3){assert.equal(state.enemies[i+1].status,'available');assert.ok(state.enemies.slice(i+2).every(x=>x.status==='locked'));}
  else assert.equal(state.enemies[4].status,'available');
 }
 const guardian=await call('/api/combat/start',{characterId:c.id,areaId:area.id,enemyId:area.enemies[4].id,requestId:rid()});
 assert.equal(guardian.status,201);
 await winEncounter(db,call,c,(await guardian.json()).encounter);
 assert.equal((await overview(call,c)).expanded.areas[0].status,'cleared');
}));

test('Trial Tower unlocks after three regions, has 40 sequential unique floors and grants tower-only gear once',()=>fixture(async({db,call})=>{
 const c=await makeCharacter(call,'TowerClimber');await completePrologue(db,call,c);
 let state=await overview(call,c);
 assert.equal(state.tower.eligible,false);
 const locked=await call('/api/combat/start',{characterId:c.id,towerFloor:1,requestId:rid()});
 assert.equal(locked.status,409);assert.equal((await locked.json()).error,'tower_locked');
 for(const area of expandedAreas.slice(0,3))await clearArea(db,call,c,area);
 state=await overview(call,c);
 assert.equal(state.tower.eligible,true);assert.equal(state.tower.total,50);assert.equal(state.tower.nextFloor,1);
 assert.deepEqual(state.tower.floors.slice(0,3).map(x=>x.status),['available','locked','locked']);
 const skip=await call('/api/combat/start',{characterId:c.id,towerFloor:2,requestId:rid()});
 assert.equal(skip.status,409);assert.equal((await skip.json()).error,'tower_floor_locked');
 for(let floor=1;floor<=50;floor++){
  if(floor===10||floor===15||floor===24||floor===25||floor===29||floor===40||floor===44||floor===45||floor===49){const skipped=await call('/api/combat/start',{characterId:c.id,towerFloor:floor+1,requestId:rid()});assert.equal(skipped.status,409);}
  db.prepare('UPDATE characters SET health=5000,mana=3000 WHERE id=?').run(c.id);
  const start=await call('/api/combat/start',{characterId:c.id,towerFloor:floor,requestId:rid()});
  assert.equal(start.status,201,await start.clone().text());
  const started=(await start.json()).encounter;
  assert.equal(started.towerFloor,floor);
  assert.equal(started.enemy.id,towerFloors[floor-1].id);
  assert.equal(started.xpReward,towerFloors[floor-1].xp);
  const result=await winEncounter(db,call,c,started);
  assert.equal(result.encounter.status,'victory');
  assert.equal(result.reward.xp,towerFloors[floor-1].xp);
  assert.equal((await overview(call,c)).tower.floors[floor-1].xp,0);
  if(floor===10){const progress=(await overview(call,c)).tower;assert.equal(progress.nextFloor,11);assert.equal(progress.chapter,2);assert.equal(progress.chapters[0].completed,10);assert.equal(progress.chapters[1].completed,0);}
  if(towerFloorRewards[floor]){
   assert.equal(result.towerReward.name,towerFloorRewards[floor].name);
   const owned=db.prepare('SELECT count(*) AS n FROM character_items WHERE character_id=? AND item_id=?').get(c.id,towerFloorRewards[floor].itemId).n;
   assert.equal(owned,1);
  }
 }
 state=await overview(call,c);
 assert.equal(state.tower.highestCleared,50);assert.equal(state.tower.nextFloor,null);
 assert.equal(state.expanded.mainCampaignContinues,true);
 const replay=await call('/api/combat/start',{characterId:c.id,towerFloor:3,requestId:rid()});assert.equal(replay.status,201);
 const replayEncounter=(await replay.json()).encounter;
 assert.equal(replayEncounter.xpReward,0);
 const before=db.prepare('SELECT level,xp,gold FROM characters WHERE id=?').get(c.id);
 const repeated=await winEncounter(db,call,c,replayEncounter);
 assert.equal(repeated.reward.xp,0);assert.equal(repeated.encounter.xpReward,0);
 assert.deepEqual({...db.prepare('SELECT level,xp,gold FROM characters WHERE id=?').get(c.id)},{...before,gold:before.gold+towerFloors[2].gold});
 assert.equal(repeated.towerReward,undefined);
 assert.equal(db.prepare("SELECT count(*) AS n FROM character_items WHERE character_id=? AND source='trial_tower'").get(c.id).n,18);
}));

test('selling a first-clear Tower reward cannot regenerate it by replaying the floor',()=>fixture(async({db,call})=>{
 const c=await makeCharacter(call,'TowerSaleGuard');await completePrologue(db,call,c);
 for(const area of expandedAreas.slice(0,3))await clearArea(db,call,c,area);
 for(let floor=1;floor<=3;floor++){
  const start=await call('/api/combat/start',{characterId:c.id,towerFloor:floor,requestId:rid()});
  assert.equal(start.status,201);const result=await winEncounter(db,call,c,(await start.json()).encounter);
  if(floor===3)assert.equal(result.towerReward.name,'Ashglass Edge');
 }
 const itemId=towerFloorRewards[3].itemId;
 const original=db.prepare('SELECT id FROM character_items WHERE character_id=? AND item_id=?').get(c.id,itemId);
 const sale=await call('/api/equipment/sell',{characterId:c.id,itemInstanceId:original.id,requestId:rid()});
 assert.equal(sale.status,200);const sold=await sale.json();
 const buyback=sold.equipment.buyback.find(x=>x.itemId===itemId);assert.ok(buyback);
 assert.equal(db.prepare('SELECT count(*) AS n FROM character_items WHERE character_id=? AND item_id=?').get(c.id,itemId).n,0);
 const gold=db.prepare('SELECT gold FROM characters WHERE id=?').get(c.id).gold;
 const replay=await call('/api/combat/start',{characterId:c.id,towerFloor:3,requestId:rid()});assert.equal(replay.status,201);
 const win=await winEncounter(db,call,c,(await replay.json()).encounter);
 assert.equal(win.towerReward,undefined);assert.ok(!win.encounter.lastEvents.some(x=>x.startsWith('Tower cache secured:')));
 assert.equal(db.prepare('SELECT gold FROM characters WHERE id=?').get(c.id).gold,gold+towerFloors[2].gold);
 assert.equal(db.prepare('SELECT count(*) AS n FROM character_items WHERE character_id=? AND item_id=?').get(c.id,itemId).n,0);
 assert.equal(db.prepare('SELECT count(*) AS n FROM equipment_buyback WHERE character_id=? AND item_id=?').get(c.id,itemId).n,1);
 db.prepare('UPDATE characters SET gold=100000 WHERE id=?').run(c.id);
 const repurchase=await call('/api/equipment/repurchase',{characterId:c.id,buybackId:buyback.buybackId,requestId:rid()});
 assert.equal(repurchase.status,200);assert.equal((await repurchase.json()).goldSpent,buyback.repurchasePrice);
 assert.equal(db.prepare('SELECT count(*) AS n FROM character_items WHERE character_id=? AND item_id=?').get(c.id,itemId).n,1);
 assert.equal(db.prepare('SELECT count(*) AS n FROM equipment_buyback WHERE character_id=? AND item_id=?').get(c.id,itemId).n,0);
}));

test('Trial Tower catalog contains 50 distinct floors, elite floor five and boss floor ten',()=>{
 assert.equal(towerFloors.length,50);assert.equal(new Set(towerFloors.map(x=>x.id)).size,50);
 assert.equal(towerFloors[4].role,'elite');assert.equal(towerFloors[9].role,'boss');
 assert.ok(towerFloors.every((f,i)=>f.floor===i+1&&f.level>=11&&f.health>0&&f.attack>0));
 assert.deepEqual(Object.keys(towerFloorRewards).map(Number).sort((a,b)=>a-b),[3,5,7,10,12,15,17,20,22,25,28,30,35,38,40,45,48,50]);
 assert.ok(towerFloorRewards[10].rarity==='epic');
});

test('equipment stat breakdown exposes base plus gear totals; unequip removes effects but keeps the item',()=>fixture(async({db,call})=>{
 const c=await makeCharacter(call,'UnequipHero','assassin');db.prepare('UPDATE characters SET gold=1000 WHERE id=?').run(c.id);
 for(const id of ['camp_iron_weapon','camp_scout_helm','camp_padded_armor','camp_trail_boots']){
  const bought=await call('/api/equipment/buy',{characterId:c.id,itemId:id,requestId:rid()});assert.equal(bought.status,200);
 }
 let snapshot=(await (await call('/api/equipment?characterId='+c.id)).json()).equipment;
 for(const item of snapshot.inventory)assert.equal((await call('/api/equipment/equip',{characterId:c.id,itemInstanceId:item.instanceId,requestId:rid()})).status,200);
 let roster=(await (await call('/api/characters')).json()).characters.find(x=>x.id===c.id);
 assert.equal(roster.stats.dexterity,13);assert.equal(roster.baseStats.dexterity,12);assert.equal(roster.equipmentBonuses.dexterity,1);
 assert.equal(roster.stats.vitality,7);assert.equal(roster.baseStats.vitality,6);assert.equal(roster.equipmentBonuses.vitality,1);
 assert.equal(roster.stats.weaponPower,2);assert.equal(roster.stats.defense,2);
 db.prepare('UPDATE characters SET health=120 WHERE id=?').run(c.id);
 const removed=await call('/api/equipment/unequip',{characterId:c.id,slot:'helmet',requestId:rid()});
 assert.equal(removed.status,200);assert.equal((await removed.json()).action,'unequipped');
 roster=(await (await call('/api/characters')).json()).characters.find(x=>x.id===c.id);
 assert.equal(roster.stats.vitality,6);assert.equal(roster.stats.maxHealth,110);assert.equal(roster.stats.health,110);
 assert.equal(roster.equipmentBonuses.vitality,0);
 snapshot=(await (await call('/api/equipment?characterId='+c.id)).json()).equipment;
 assert.equal(snapshot.inventory.length,4);assert.ok(snapshot.inventory.some(x=>x.slot==='helmet'&&!x.equipped));
 assert.equal(snapshot.equipped.find(x=>x.slot==='helmet').item,null);
 const empty=await call('/api/equipment/unequip',{characterId:c.id,slot:'helmet',requestId:rid()});
 assert.equal(empty.status,409);assert.equal((await empty.json()).error,'slot_empty');
}));

test('unequip rejects active encounters, invalid slots and foreign character access',()=>fixture(async({call,token,other})=>{
 const c=await makeCharacter(call,'UnequipGuard','assassin',token);
 const bad=await call('/api/equipment/unequip',{characterId:c.id,slot:'wings',requestId:rid()},token);assert.equal(bad.status,400);
 const foreign=await call('/api/equipment/unequip',{characterId:c.id,slot:'weapon',requestId:rid()},other);assert.equal(foreign.status,404);
 const start=await call('/api/combat/start',{characterId:c.id,enemyId:'ash_wolf',requestId:rid()},token);assert.equal(start.status,201);
 const blocked=await call('/api/equipment/unequip',{characterId:c.id,slot:'weapon',requestId:rid()},token);assert.equal(blocked.status,409);assert.equal((await blocked.json()).error,'encounter_active');
}));

test('schema 7 to 9 migrations preserve existing characters, gear, equipped slots, encounters and receipts',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ashen-stage083-migrate-')),path=join(dir,'legacy.sqlite');
 try{
  let db=new DatabaseSync(path);
  for(const f of ['001_foundation.sql','002_auth.sql','003_characters.sql','004_combat.sql','005_route.sql','006_expanded_areas.sql','007_equipment.sql'])
   db.exec(readFileSync(new URL('../migrations/'+f,import.meta.url),'utf8'));
  db.exec("INSERT INTO accounts(id) VALUES ('legacy'); INSERT INTO characters(id,account_id,name,class_id,level,xp,gold,health,mana) VALUES ('hero','legacy','OldHero','assassin',10,86,1237,56,24)");
  db.exec(`INSERT INTO character_items(id,character_id,item_id,item_name,slot,rarity,source,bonuses_json) VALUES ('item','hero','camp_iron_weapon','Camp-Issued Iron Weapon','weapon','common','camp_store','{"weaponPower":2}')`);
  db.exec("INSERT INTO character_equipment(character_id,slot,item_instance_id) VALUES ('hero','weapon','item')");
  db.exec("INSERT INTO combat_encounters(id,start_request_id,character_id,enemy_id,enemy_name,enemy_level,enemy_health,enemy_max_health,enemy_attack,enemy_defense,enemy_evasion,xp_reward,gold_reward,status,turn,last_events,route_node,area_id) VALUES ('fight','request','hero','ash_wolf','Ash Wolf',1,0,44,8,1,0.08,34,11,'victory',1,'[]',1,NULL)");
  db.exec("INSERT INTO combat_encounters(id,start_request_id,character_id,enemy_id,enemy_name,enemy_level,enemy_health,enemy_max_health,enemy_attack,enemy_defense,enemy_evasion,xp_reward,gold_reward,status,turn,last_events,route_node,area_id) VALUES ('active-fight','active-request','hero','mire_slime','Mire Slime',2,40,40,9,1,0.1,40,12,'active',0,'[]',NULL,NULL)");
  db.exec("INSERT INTO combat_request_receipts(request_id,account_id,payload_hash,status_code,response_json) VALUES ('receipt','legacy',printf('%064d',0),200,'{}')");
  db.close();db=openDatabase(path);
  assert.equal(db.prepare('SELECT max(version) AS v FROM schema_migrations').get().v,46);
  assert.equal(db.prepare("SELECT name,level,xp,gold,health,mana FROM characters WHERE id='hero'").get().gold,1237);
  assert.equal(db.prepare("SELECT count(*) AS n FROM character_items WHERE id='item'").get().n,1);
  assert.equal(db.prepare("SELECT count(*) AS n FROM character_equipment WHERE character_id='hero' AND slot='weapon'").get().n,1);
  assert.equal(db.prepare("SELECT tower_floor FROM combat_encounters WHERE id='fight'").get().tower_floor,null);
  assert.equal(db.prepare("SELECT status,tower_floor FROM combat_encounters WHERE id='active-fight'").get().status,'active');
  assert.equal(db.prepare("SELECT count(*) AS n FROM combat_encounters WHERE character_id='hero' AND status='active'").get().n,1);
  assert.equal(db.prepare("SELECT count(*) AS n FROM combat_request_receipts WHERE request_id='receipt'").get().n,1);
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
  db.close();
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('Stage 08.3 UI swaps map and fight views, enforces visible stat math and exposes unequip',()=>{
 const app=readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 const css=readFileSync(new URL('../public/style.css',import.meta.url),'utf8');
 assert.match(app,/if\(showBattle\)renderBattleEncounter/);
 assert.match(app,/else adventureShell\.append\(adventure\.content\)/);
 assert.doesNotMatch(app,/Open map/);
 assert.match(app,/renderExpandedAreaBoard/);assert.match(app,/Defeat the previous creature to unlock this one/);
 assert.match(app,/Base 0 \+ Gear/);assert.match(app,/stat-breakdown/);
 assert.match(app,/api\/equipment\/unequip/);assert.match(app,/tiny-gear-button/);
 assert.match(css,/\.area-sequential-roster/);assert.match(css,/\.tower-floor-grid/);
 assert.match(app,/tower-floor-state/);
 assert.match(app,/if\(tab\.id==='world'\)worldMapModes\.set\(c\.id,'map'\)/);
 assert.match(app,/e\?\.status==='active'\|\|\(e\?\.status==='defeat'&&c\.stats\.health<=0\)/);
 const tower=readFileSync(new URL('../src/tower.mjs',import.meta.url),'utf8');
 assert.match(tower,/The Gilded Executioner/);assert.match(tower,/The Ascendant Warden/);
 for(const floor of [1,2,3,4,5,6,7,8,9,10]){
  const id=towerFloors[floor-1].id;
  assert.ok(readFileSync(new URL(`../public/art/mob-${id}-placeholder.svg`,import.meta.url),'utf8').includes('TRIAL TOWER · TEMPORARY ART'));
  assert.ok(readFileSync(new URL('../src/server.mjs',import.meta.url),'utf8').includes(`/art/mob-${id}-placeholder.svg`));
 }
});

// Full-health deterministic combat checks for representative new floors. Prerequisite
// victories are seeded solely to exercise the real combat path without grinding.
for(const [classId,abilityId] of Object.entries({warrior:'shieldbreaker',mage:'arcane_bolt',ranger:'piercing_shot',assassin:'shadow_strike',necromancer:'soul_drain',paladin:'radiant_smite'})){
 test(`Hollow Sanctum ${classId}: real combat at floors 11 and 25 with prior earned gear`,()=>fixture(async({db,call})=>{
  const c=await makeCharacter(call,'Balance_'+classId,classId);await completePrologue(db,call,c);
  for(const area of expandedAreas.slice(0,3))await clearArea(db,call,c,area);
  const seedFloor=f=>db.prepare(`INSERT INTO combat_encounters(id,start_request_id,character_id,enemy_id,enemy_name,enemy_level,enemy_health,enemy_max_health,enemy_attack,enemy_defense,enemy_evasion,xp_reward,gold_reward,status,turn,tower_floor) VALUES (?,?,?,?,?,?,0,?,?,?,?,?,?,'victory',1,?)`).run(rid(),rid(),c.id,f.id,f.name,f.level,f.health,f.attack,f.defense,f.evasion,f.xp,f.gold,f.floor);
  function equipPrior(floor){
   db.prepare('DELETE FROM character_equipment WHERE character_id=?').run(c.id);
   const bySlot=new Map(campStoreItems.map(r=>[r.slot,{...r,itemId:r.id,source:'camp_store'}]));
   for(const [f,r] of Object.entries(towerFloorRewards))if(Number(f)<floor)bySlot.set(r.slot,{...r,source:'trial_tower'});
   for(const r of bySlot.values()){
    let item=db.prepare('SELECT id FROM character_items WHERE character_id=? AND item_id=?').get(c.id,r.itemId);
    if(!item){item={id:rid()};db.prepare('INSERT INTO character_items(id,character_id,item_id,item_name,slot,rarity,source,bonuses_json) VALUES (?,?,?,?,?,?,?,?)').run(item.id,c.id,r.itemId,r.name,r.slot,r.rarity,r.source,JSON.stringify(r.bonuses));}
    db.prepare('INSERT INTO character_equipment(character_id,slot,item_instance_id) VALUES (?,?,?)').run(c.id,r.slot,item.id);
   }
  }
  for(const [floor,level] of [[11,16],[11,21],[25,35]]){
   const prior=new Set(db.prepare("SELECT tower_floor FROM combat_encounters WHERE character_id=? AND status='victory' AND tower_floor IS NOT NULL").all(c.id).map(x=>x.tower_floor));
   for(const f of towerFloors.slice(0,floor-1))if(!prior.has(f.floor))seedFloor(f);
   equipPrior(floor);
   db.prepare('UPDATE characters SET level=?,xp=0,health=5000,mana=3000 WHERE id=?').run(level,c.id);
   const full=(await overview(call,c)).character.stats;db.prepare('UPDATE characters SET health=?,mana=? WHERE id=?').run(full.maxHealth,full.maxMana,c.id);
   const start=await call('/api/combat/start',{characterId:c.id,towerFloor:floor,requestId:rid()});assert.equal(start.status,201,await start.clone().text());
   let result=await start.json();assert.equal(result.encounter.enemy.health,towerFloors[floor-1].health);
   for(let i=0;i<50&&result.encounter.status==='active';i++){
    const cast=!(result.encounter.abilityCooldowns?.[abilityId]>0)&&result.character.stats.mana>=classAbility(classId,result.character.level).manaCost;
    const req={characterId:c.id,encounterId:result.encounter.id,expectedTurn:result.encounter.turn,...(cast?{action:'ability',abilityId}:{action:'attack'}),requestId:rid()};
    const action=await call('/api/combat/action',req);assert.equal(action.status,200,await action.clone().text());result=await action.json();
   }
   assert.equal(result.encounter.status,'victory',`${classId} floor ${floor}`);
   assert.ok(result.character.stats.health>0);
   console.log(`Balance ${classId} floor ${floor} level ${level}: ${result.encounter.turn} turns, ${result.character.stats.health}/${result.character.stats.maxHealth} HP`);
  }
 }));
}


test('Tower XP is first-victory only per character and floor, including legacy in-progress replays',()=>fixture(async({db,call})=>{
 const c=await makeCharacter(call,'FirstClearXP');await completePrologue(db,call,c);
 for(const area of expandedAreas.slice(0,3))await clearArea(db,call,c,area);
 const f=towerFloors[0];
 // An attempt that ends in escape is not a clear.
 const begin=()=>call('/api/combat/start',{characterId:c.id,towerFloor:1,requestId:rid()});
 const attempt=(await (await begin()).json()).encounter;
 const fled=await call('/api/combat/action',{characterId:c.id,encounterId:attempt.id,expectedTurn:0,action:'flee',requestId:rid()});
 assert.equal((await fled.json()).encounter.status,'fled');
 assert.equal((await overview(call,c)).tower.floors[0].xp,f.xp);
 const first=(await (await begin()).json()).encounter;
 const result=await winEncounter(db,call,c,first);
 assert.equal(result.reward.xp,f.xp);
 const snapshot=(await overview(call,c)).tower.floors[0];
 assert.equal(snapshot.xp,0);assert.equal(snapshot.firstClearXp,f.xp);assert.equal(snapshot.xpClaimed,true);
 // Simulate a battle started by the old build before upgrade with nonzero XP stored.
 const legacy=(await (await begin()).json()).encounter;
 db.prepare('UPDATE combat_encounters SET xp_reward=?,enemy_health=1 WHERE id=?').run(f.xp,legacy.id);
 assert.equal((await overview(call,c)).encounter.xpReward,0);
 const before=db.prepare('SELECT level,xp,gold FROM characters WHERE id=?').get(c.id);
 const action={characterId:c.id,encounterId:legacy.id,expectedTurn:0,action:'attack',requestId:rid()};
 const win=await call('/api/combat/action',action);assert.equal(win.status,200);const payload=await win.json();
 assert.equal(payload.reward.xp,0);assert.equal(payload.encounter.xpReward,0);assert.match(payload.events.join(' '),/First-clear XP already claimed/);
 assert.deepEqual(await (await call('/api/combat/action',action)).json(),payload);
 assert.deepEqual({...db.prepare('SELECT level,xp,gold FROM characters WHERE id=?').get(c.id)},{...before,gold:before.gold+f.gold});
 assert.equal(db.prepare('SELECT xp_reward FROM combat_encounters WHERE id=?').get(legacy.id).xp_reward,0);
 assert.equal(db.prepare('SELECT xp_reward FROM combat_encounters WHERE id=?').get(first.id).xp_reward,f.xp);
 // Repeat an ordinary encounter to verify XP is unchanged outside the Tower.
 const ordinary=await call('/api/combat/start',{characterId:c.id,routeNode:1,requestId:rid()});assert.equal(ordinary.status,201);
 const normal=(await ordinary.json()).encounter;const normalWin=await winEncounter(db,call,c,normal);assert.ok(normalWin.reward.xp>0);
 const another=await makeCharacter(call,'OtherClimber');await completePrologue(db,call,another);
 for(const area of expandedAreas.slice(0,3))await clearArea(db,call,another,area);
 const own=(await (await call('/api/combat/start',{characterId:another.id,towerFloor:1,requestId:rid()})).json()).encounter;
 assert.equal(own.xpReward,f.xp);assert.equal((await winEncounter(db,call,another,own)).reward.xp,f.xp);
}));


test('Frontier enforces completion, level-independent sequence, ownership and permanent first-clear gear',()=>fixture(async({db,call,other})=>{
 const {frontierAreas}=await import('../src/frontier.mjs'),area=frontierAreas[0];
 const c=await makeCharacter(call,'FrontierHero');
 const start=async(i,token)=>call('/api/combat/start',{characterId:c.id,areaId:area.id,enemyId:area.enemies[i].id,requestId:rid()},token);
 assert.equal((await start(0)).status,409);
 await completePrologue(db,call,c);for(const a of expandedAreas)await clearArea(db,call,c,a);
 db.prepare('UPDATE characters SET level=21,xp=0,health=1000,mana=1000 WHERE id=?').run(c.id);
 assert.equal((await overview(call,c)).expanded.beyond.eligible,true);assert.equal((await start(1)).status,409);assert.equal((await start(0,other)).status,404);
 for(let i=0;i<5;i++){
  db.prepare('UPDATE characters SET level=?,xp=0,health=1000,mana=1000 WHERE id=?').run(21,c.id);
  const response=await start(i);assert.equal(response.status,201,await response.clone().text());
  const result=await winEncounter(db,call,c,(await response.json()).encounter);assert.equal(result.encounter.status,'victory');
  assert.equal(Boolean(result.frontierReward),i===2||i===4);
  if(i<4){assert.equal((await overview(call,c)).expanded.beyond.areas[0].enemies[i+1].status,'available');if(i<3)assert.equal((await start(i+2)).status,409);}
 }
 let state=(await overview(call,c));assert.equal(state.expanded.beyond.completed,1);assert.equal(state.expanded.completed,5);
 const drop=state.equipment.inventory.find(x=>x.itemId==='frontier_regent_bulwark');assert.ok(drop);
 const sold=await call('/api/equipment/sell',{characterId:c.id,itemInstanceId:drop.instanceId,requestId:rid()});assert.equal(sold.status,200);
 const replay=await start(4);assert.equal(replay.status,201);const result=await winEncounter(db,call,c,(await replay.json()).encounter);assert.equal(result.frontierReward,undefined);
 state=await overview(call,c);assert.ok(!state.equipment.inventory.some(x=>x.itemId===drop.itemId));assert.ok(state.equipment.buyback.some(x=>x.itemId===drop.itemId));
 assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
}));

// Stage 09.6B: real authenticated starts/actions, deterministic HP fixture for progression (not balance).
test('Shattered Glacier gates, rewards, replay and character isolation',()=>fixture(async({db,call,other})=>{
 const {frontierAreas}=await import('../src/frontier.mjs');const [pass,glacier]=frontierAreas;
 const c=await makeCharacter(call,'GlacierHero');await completePrologue(db,call,c);
 for(const a of expandedAreas)await clearArea(db,call,c,a);
 db.prepare('UPDATE characters SET level=50,xp=0,health=5000,mana=3000 WHERE id=?').run(c.id);
 const start=(i,session)=>call('/api/combat/start',{characterId:c.id,areaId:glacier.id,enemyId:glacier.enemies[i].id,requestId:rid()},session);
 assert.equal((await start(0)).status,409);await clearArea(db,call,c,pass);
 db.prepare('UPDATE characters SET level=31,xp=0,health=5000,mana=3000 WHERE id=?').run(c.id);assert.equal((await overview(call,c)).expanded.beyond.areas[1].status,'available');assert.equal((await start(1)).status,409);assert.equal((await start(0,other)).status,404);
 for(let i=0;i<5;i++){
  db.prepare('UPDATE characters SET level=?,xp=0,health=5000,mana=3000 WHERE id=?').run(31,c.id);
  const r=await start(i);assert.equal(r.status,201,await r.clone().text());const e=(await r.json()).encounter;
  const result=await winEncounter(db,call,c,e);assert.equal(result.encounter.status,'victory');assert.equal(Boolean(result.frontierReward),[2,4].includes(i));
  if(i<4){assert.equal((await overview(call,c)).expanded.beyond.areas[1].enemies[i+1].status,'available');if(i<3)assert.equal((await start(i+2)).status,409);}
 }
 let state=await overview(call,c);assert.equal(state.expanded.beyond.completed,2);assert.equal(state.expanded.beyond.route[3].status,'available');assert.equal(state.expanded.beyond.route[2].playable,false);assert.equal(state.expanded.beyond.route.find(n=>n.id==='demon_trials').playable,false);
 const drop=state.equipment.inventory.find(x=>x.itemId==='frontier_tyrant_edge');assert.ok(drop);
 assert.equal((await call('/api/equipment/sell',{characterId:c.id,itemInstanceId:drop.instanceId,requestId:rid()})).status,200);
 const replay=await start(4);assert.equal(replay.status,201);assert.equal((await winEncounter(db,call,c,(await replay.json()).encounter)).frontierReward,undefined);
 const sibling=await makeCharacter(call,'GlacierSibling');assert.equal((await overview(call,sibling)).expanded.beyond.areas[1].completed,0);
 assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
}));

test('Schema 25 upgrade retains active encounters, potion use, cooldowns, gear and history byte-for-value',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ashen-glacier-')),path=join(dir,'save.sqlite');let db;
 try{db=new DatabaseSync(path);db.exec('PRAGMA foreign_keys=ON');for(const file of readdirSync(new URL('../migrations/',import.meta.url)).filter(f=>f.endsWith('.sql')&&Number(f.slice(0,3))<=25).sort())db.exec(readFileSync(new URL('../migrations/'+file,import.meta.url),'utf8'));
 db.exec(`INSERT INTO accounts(id) VALUES('old'); INSERT INTO characters(id,account_id,name,class_id,level,health,mana,gold) VALUES('hero','old','Veteran','assassin',38,450,120,999); INSERT INTO combat_encounters(id,start_request_id,character_id,enemy_id,enemy_name,enemy_level,enemy_health,enemy_max_health,enemy_attack,enemy_defense,enemy_evasion,xp_reward,gold_reward,status,turn,area_id) VALUES('fight','req','hero','frostgate_regent','Regent',32,900,1450,94,31,.07,780,300,'active',3,'frostveil_pass'); INSERT INTO encounter_potion_usage VALUES('fight',1); INSERT INTO encounter_ability_cooldowns VALUES('fight','veil_cut',5); INSERT INTO character_items(id,character_id,item_id,item_name,slot,rarity,source,bonuses_json,enhancement_level) VALUES('item','hero','test_item','Old Weapon','weapon','rare','quest','{"weaponPower":6}',3);`);
 const tables=db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name!='schema_migrations' ORDER BY name").all().map(r=>r.name);
 const snapshot=()=>tables.map(t=>db.prepare('SELECT * FROM '+t+' ORDER BY 1').all().map(row=>['character_items','equipment_buyback'].includes(t)?Object.assign(Object.create(null),{ascension_stars:0},row):row));const before=snapshot();db.close();db=openDatabase(path);assert.deepEqual(snapshot(),before);assert.equal(db.prepare('SELECT max(version) v FROM schema_migrations').get().v,46);assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');assert.ok(db.prepare("SELECT name FROM sqlite_master WHERE name='journal_victories_by_day'").get());assert.throws(()=>db.exec("UPDATE combat_encounters SET area_id='glacial_basin' WHERE id='fight'"));db.close();db=openDatabase(path);assert.deepEqual(snapshot(),before);
 }finally{try{db?.close()}catch{}rmSync(dir,{recursive:true,force:true});}
});

test('Winter Citadel victory gates, optional cave eligibility, reward replay and base class preservation',()=>fixture(async({db,call,other})=>{
 const {frontierAreas}=await import('../src/frontier.mjs');const [pass,glacier,citadel]=frontierAreas;
 const c=await makeCharacter(call,'CitadelHero');await completePrologue(db,call,c);for(const a of expandedAreas)await clearArea(db,call,c,a);
 const start=(i,session)=>call('/api/combat/start',{characterId:c.id,areaId:citadel.id,enemyId:citadel.enemies[i].id,requestId:rid()},session);
 assert.equal((await start(0)).status,409);await clearArea(db,call,c,pass);assert.equal((await start(0)).status,409);await clearArea(db,call,c,glacier);
 assert.equal((await start(1)).status,409);assert.equal((await start(0,other)).status,404);
 for(let i=0;i<5;i++){
  db.prepare('UPDATE characters SET level=30,xp=0,health=5000,mana=3000 WHERE id=?').run(c.id);
  const r=await start(i);assert.equal(r.status,201,await r.clone().text());const outcome=await winEncounter(db,call,c,(await r.json()).encounter);assert.equal(outcome.encounter.status,'victory');assert.equal(Boolean(outcome.frontierReward),[2,4].includes(i));if(i<4)assert.equal((await overview(call,c)).expanded.beyond.areas[2].enemies[i+1].status,'available');if(i<3)assert.equal((await start(i+2)).status,409);
 }
 let s=await overview(call,c);assert.equal(s.expanded.beyond.completed,3);assert.equal(s.character.classId,'assassin');assert.equal(s.expanded.beyond.route[2].midpointMet,true);assert.equal(s.expanded.beyond.route[2].levelMet,false);assert.equal(s.expanded.beyond.route[2].optional,true);assert.deepEqual(s.expanded.beyond.route[4].requires,['winter_citadel']);assert.equal(s.expanded.beyond.route[2].playable,false);
 db.prepare('UPDATE characters SET level=50 WHERE id=?').run(c.id);s=await overview(call,c);assert.equal(s.expanded.beyond.route[2].levelMet,true);assert.equal(s.expanded.beyond.route[2].playable,false);
 const item=s.equipment.inventory.find(x=>x.itemId==='frontier_winter_sovereign_signet');assert.ok(item);assert.equal((await call('/api/equipment/sell',{characterId:c.id,itemInstanceId:item.instanceId,requestId:rid()})).status,200);
 const replay=await start(4);assert.equal(replay.status,201);assert.equal((await winEncounter(db,call,c,(await replay.json()).encounter)).frontierReward,undefined);
 const sibling=await makeCharacter(call,'CitadelSibling');assert.equal((await overview(call,sibling)).expanded.beyond.route[2].midpointMet,false);assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
}));

test('Schema 26 to 27 preserves active Glacier combat and dependent records',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ashen-citadel-')),path=join(dir,'save.sqlite');let db;
 try{db=new DatabaseSync(path);db.exec('PRAGMA foreign_keys=ON');for(const f of readdirSync(new URL('../migrations/',import.meta.url)).filter(f=>f.endsWith('.sql')&&Number(f.slice(0,3))<=26).sort())db.exec(readFileSync(new URL('../migrations/'+f,import.meta.url),'utf8'));
 db.exec(`INSERT INTO accounts(id) VALUES('old'); INSERT INTO characters(id,account_id,name,class_id,level,health,mana,gold) VALUES('hero','old','Veteran','assassin',38,450,120,999); INSERT INTO combat_encounters(id,start_request_id,character_id,enemy_id,enemy_name,enemy_level,enemy_health,enemy_max_health,enemy_attack,enemy_defense,enemy_evasion,xp_reward,gold_reward,status,turn,area_id) VALUES('fight','req','hero','glacier_fang','Glacier Fang',34,900,1650,104,34,.12,860,330,'active',3,'glacial_basin'); INSERT INTO encounter_potion_usage VALUES('fight',1); INSERT INTO encounter_ability_cooldowns VALUES('fight','veil_cut',5);`);
 const tables=db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name!='schema_migrations' ORDER BY name").all().map(r=>r.name);const snapshot=()=>tables.map(t=>db.prepare('SELECT * FROM '+t+' ORDER BY 1').all().map(row=>['character_items','equipment_buyback'].includes(t)?Object.assign(Object.create(null),{ascension_stars:0},row):row));const before=snapshot();db.close();db=openDatabase(path);assert.deepEqual(snapshot(),before);assert.equal(db.prepare('SELECT max(version) v FROM schema_migrations').get().v,46);assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');assert.throws(()=>db.exec("UPDATE combat_encounters SET area_id='winter_citadel' WHERE id='fight'"));
 }finally{try{db?.close()}catch{}rmSync(dir,{recursive:true,force:true});}
});

// Stage 09.8G: full-schema authenticated campaign settlement, synthetic one-HP enemies (not balance).
test('Region 03 discovery is independent of optional trials, promotion and stars; real trial victory and replay settle shards',()=>fixture(async({db,call})=>{
 const {frontierAreas}=await import('../src/frontier.mjs');
 const c=await makeCharacter(call,'OptionalTrialsHero');await completePrologue(db,call,c);
 for(const a of expandedAreas)await clearArea(db,call,c,a);
 for(const a of frontierAreas.slice(0,5))await clearArea(db,call,c,a);
 const gate=frontierAreas[5],trials=frontierAreas[6];
 const state=async()=> (await overview(call,c)).expanded.beyond;
 const exit=s=>s.route.find(n=>n.id==='region03_exit');
 assert.equal(exit(await state()).status,'locked');
 const start=async(area,e)=>{
  db.prepare('UPDATE characters SET health=5000,mana=3000 WHERE id=?').run(c.id);
  const r=await call('/api/combat/start',{characterId:c.id,areaId:area.id,enemyId:e.id,requestId:rid()});
  assert.equal(r.status,201,await r.clone().text());return (await r.json()).encounter;
 };
 const rejected=await call('/api/combat/start',{characterId:c.id,areaId:trials.id,enemyId:trials.enemies[0].id,requestId:rid()});assert.equal(rejected.status,409);
 for(const e of gate.enemies){const r=await winEncounter(db,call,c,await start(gate,e));assert.equal(r.encounter.status,'victory');}
 let s=await state();assert.equal(s.completed,6);assert.equal(s.total,6);assert.equal(exit(s).status,'discovered');assert.equal(exit(s).playable,false);assert.equal(s.areas[6].completed,0);assert.equal(s.areas[6].trialMaterials.earned,0);
 assert.equal(db.prepare('SELECT class_id FROM characters WHERE id=?').get(c.id).class_id,'assassin');
 assert.equal(db.prepare('SELECT COUNT(*) n FROM equipment_star_debits WHERE character_id=?').get(c.id).n,0);
 for(const earned of [3,4]){const r=await winEncounter(db,call,c,await start(trials,trials.enemies[0]));assert.equal(r.encounter.status,'victory');s=await state();assert.equal(s.areas[6].trialMaterials.earned,earned);assert.equal(exit(s).status,'discovered');assert.equal(s.completed,6);}
 assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
}));
