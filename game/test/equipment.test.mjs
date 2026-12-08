import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openDatabase} from '../src/db.mjs';
import {createAuth} from '../src/auth.mjs';
import {createCharacters} from '../src/characters.mjs';
import {createCombat} from '../src/combat.mjs';
import {createEquipment,equipmentSlots,campStoreItems} from '../src/equipment.mjs';
import {handle} from '../src/app.mjs';

const origin='http://127.0.0.1:8787',now=1700000000000;
const hash=t=>createHash('sha256').update(t).digest('hex');
function seed(db,id,token){db.prepare('INSERT INTO accounts(id) VALUES (?)').run(id);db.prepare('INSERT INTO credentials(account_id,username,salt,password_hash) VALUES (?,?,?,?)').run(id,id+'user','0'.repeat(32),'0'.repeat(128));db.prepare('INSERT INTO sessions(token_hash,account_id,expires_at) VALUES (?,?,?)').run(hash(token),id,now+60000);}
async function fixture(fn,options={}){
 const db=openDatabase(':memory:'),a='a'.repeat(64),b='b'.repeat(64);seed(db,'alpha',a);seed(db,'bravo',b);
 const clock=()=>now,auth=createAuth(db,{clock}),characters=createCharacters(db,{clock}),combat=createCombat(db,{clock,rng:()=>0.5,expandedEnabled:true}),equipment=createEquipment(db,{clock,rng:options.rng??(()=>0.5)});
 const call=(path,body,token=a,opts={})=>{const method=opts.method??(body===undefined?'GET':'POST');const headers={...(token?{cookie:'ashen_session='+token}:{}),...(body===undefined?{}:{origin,'content-type':'application/json'}),...opts.headers};return handle(new Request(origin+path,{method,headers,...(body===undefined?{}:{body:JSON.stringify(body)})}),{origin,auth,characters,combat,equipment,health:()=>true,assets:{}});};
 try{await fn({db,call,a,b});}finally{db.close();}
}
async function makeCharacter(call,name='GearHero',classId='assassin',token){const r=await call('/api/characters',{name,classId},token);assert.equal(r.status,201);return (await r.json()).character;}
const reqId=()=>randomUUID();
async function buy(call,c,itemId,token){const body={characterId:c.id,itemId,requestId:reqId()};const r=await call('/api/equipment/buy',body,token);return {body,r,result:await r.json()};}

test('Stage 08 migration 007 preserves schema-6 character, combat, route and receipt data',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ashen-stage08-migrate-')),path=join(dir,'legacy.sqlite');
 try{
  let db=new DatabaseSync(path);
  for(const file of ['001_foundation.sql','002_auth.sql','003_characters.sql','004_combat.sql','005_route.sql','006_expanded_areas.sql'])db.exec(readFileSync(new URL('../migrations/'+file,import.meta.url),'utf8'));
  db.exec("INSERT INTO accounts(id) VALUES ('legacy'); INSERT INTO characters(id,account_id,name,class_id,level,xp,gold,health,mana) VALUES ('hero','legacy','OldHero','assassin',7,50,388,68,28)");
  db.exec("INSERT INTO combat_encounters(id,start_request_id,character_id,enemy_id,enemy_name,enemy_level,enemy_health,enemy_max_health,enemy_attack,enemy_defense,enemy_evasion,xp_reward,gold_reward,status,turn,last_events,route_node,area_id) VALUES ('fight','request','hero','ash_wolf','Ash Wolf',1,20,44,8,1,0.08,34,11,'victory',1,'[]',1,NULL)");
  db.exec("INSERT INTO combat_request_receipts(request_id,account_id,payload_hash,status_code,response_json) VALUES ('receipt','legacy',printf('%064d',0),200,'{}')");db.close();
  db=openDatabase(path);
  assert.equal(db.prepare('SELECT max(version) AS v FROM schema_migrations').get().v,46);
  const c=db.prepare("SELECT name,level,xp,gold,health,mana FROM characters WHERE id='hero'").get();
  assert.deepEqual({...c},{name:'OldHero',level:7,xp:50,gold:388,health:68,mana:28});
  assert.equal(db.prepare("SELECT count(*) AS n FROM combat_encounters WHERE id='fight' AND area_id IS NULL AND route_node=1 AND tower_floor IS NULL").get().n,1);
  assert.equal(db.prepare("SELECT count(*) AS n FROM combat_request_receipts WHERE request_id='receipt'").get().n,1);
  assert.equal(db.prepare('SELECT count(*) AS n FROM character_items').get().n,0);
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);db.close();
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('Ashen Camp offers six common equipment slots including Ring and Necklace, without wings or aura',()=>fixture(async({call})=>{
 const c=await makeCharacter(call);const r=await call('/api/equipment?characterId='+c.id);assert.equal(r.status,200);
 const {equipment}=await r.json();assert.deepEqual(equipment.slots.map(x=>x.id),['weapon','helmet','armor','boots','ring','necklace']);
 assert.equal(equipment.shop.length,6);assert.ok(equipment.shop.every(x=>x.rarity==='common'));
 assert.deepEqual(equipment.shop.map(x=>x.slot),['weapon','helmet','armor','boots','ring','necklace']);
 assert.equal(equipment.inventory.length,0);assert.equal(equipment.equipped.filter(x=>x.item).length,0);
 assert.match(equipment.shopPolicy,/Six common starter items/);assert.equal(equipmentSlots.length,6);assert.equal(campStoreItems.length,6);
}));

test('shop purchase charges server-owned price once, stores common item and is idempotent',()=>fixture(async({db,call})=>{
 const c=await makeCharacter(call);db.prepare('UPDATE characters SET gold=500 WHERE id=?').run(c.id);
 const body={characterId:c.id,itemId:'camp_iron_weapon',requestId:reqId()};
 const first=await call('/api/equipment/buy',body),again=await call('/api/equipment/buy',body);
 assert.equal(first.status,200);const firstPayload=await first.json();assert.deepEqual(await again.json(),firstPayload);
 assert.equal(db.prepare('SELECT gold FROM characters WHERE id=?').get(c.id).gold,425);
 assert.equal(db.prepare('SELECT count(*) AS n FROM character_items WHERE character_id=?').get(c.id).n,1);
 assert.equal(firstPayload.equipment.inventory[0].rarity,'common');
 const changed=await call('/api/equipment/buy',{...body,itemId:'camp_scout_helm'});assert.equal(changed.status,409);
}));

test('store prevents duplicate ownership and insufficient gold without changing currency',()=>fixture(async({db,call})=>{
 const c=await makeCharacter(call);db.prepare('UPDATE characters SET gold=74 WHERE id=?').run(c.id);
 const poor=await call('/api/equipment/buy',{characterId:c.id,itemId:'camp_iron_weapon',requestId:reqId()});assert.equal(poor.status,409);assert.equal((await poor.json()).error,'insufficient_gold');
 assert.equal(db.prepare('SELECT gold FROM characters WHERE id=?').get(c.id).gold,74);
 db.prepare('UPDATE characters SET gold=500 WHERE id=?').run(c.id);
 assert.equal((await buy(call,c,'camp_iron_weapon')).r.status,200);
 const duplicate=await call('/api/equipment/buy',{characterId:c.id,itemId:'camp_iron_weapon',requestId:reqId()});assert.equal(duplicate.status,409);assert.equal((await duplicate.json()).error,'already_owned');
}));

test('equipping weapon, helmet, armor and boots applies server-owned stats and updates character roster',()=>fixture(async({db,call})=>{
 const c=await makeCharacter(call,'Equipper','assassin');db.prepare('UPDATE characters SET gold=1000 WHERE id=?').run(c.id);
 for(const id of campStoreItems.map(x=>x.id))assert.equal((await buy(call,c,id)).r.status,200);
 let overview=await (await call('/api/equipment?characterId='+c.id)).json();
 for(const item of overview.equipment.inventory){const r=await call('/api/equipment/equip',{characterId:c.id,itemInstanceId:item.instanceId,requestId:reqId()});assert.equal(r.status,200);}
 const roster=await (await call('/api/characters')).json();const updated=roster.characters.find(x=>x.id===c.id);
 assert.equal(updated.stats.weaponPower,2);assert.equal(updated.stats.defense,2);assert.equal(updated.stats.vitality,7);assert.equal(updated.stats.dexterity,14);assert.equal(updated.stats.maxHealth,120);
 assert.equal(db.prepare('SELECT count(*) AS n FROM character_equipment WHERE character_id=?').get(c.id).n,6);
 const other=await makeCharacter(call,'OtherGear');
 const equippedInstance=overview.equipment.inventory[0].instanceId;
 assert.throws(()=>db.prepare('INSERT INTO character_equipment(character_id,slot,item_instance_id) VALUES (?,?,?)').run(other.id,'weapon',equippedInstance));
 overview=await (await call('/api/combat?characterId='+c.id)).json();assert.equal(overview.equipment.equipped.filter(x=>x.item).length,6);
 assert.equal(overview.character.stats.weaponPower,2);assert.equal(overview.character.stats.defense,2);
}));

test('weapon improves damage and armor reduces incoming damage in server combat',()=>fixture(async({db,call})=>{
 const c=await makeCharacter(call,'BattleGear','assassin');db.prepare('UPDATE characters SET gold=1000 WHERE id=?').run(c.id);
 for(const id of ['camp_iron_weapon','camp_padded_armor'])await buy(call,c,id);
 const items=(await (await call('/api/equipment?characterId='+c.id)).json()).equipment.inventory;
 for(const item of items)assert.equal((await call('/api/equipment/equip',{characterId:c.id,itemInstanceId:item.instanceId,requestId:reqId()})).status,200);
 const start=await call('/api/combat/start',{characterId:c.id,enemyId:'ash_wolf',requestId:reqId()});assert.equal(start.status,201);const encounter=(await start.json()).encounter;
 const attack=await call('/api/combat/action',{characterId:c.id,encounterId:encounter.id,expectedTurn:0,action:'attack',requestId:reqId()});assert.equal(attack.status,200);
 const result=await attack.json();assert.equal(result.encounter.enemy.health,32);assert.equal(result.character.stats.health,102);
}));

test('buy and equip are blocked during an active encounter',()=>fixture(async({call})=>{
 const c=await makeCharacter(call);const start=await call('/api/combat/start',{characterId:c.id,enemyId:'ash_wolf',requestId:reqId()});assert.equal(start.status,201);
 const buyResult=await call('/api/equipment/buy',{characterId:c.id,itemId:'camp_iron_weapon',requestId:reqId()});assert.equal(buyResult.status,409);assert.equal((await buyResult.json()).error,'encounter_active');
 const equipResult=await call('/api/equipment/equip',{characterId:c.id,itemInstanceId:randomUUID(),requestId:reqId()});assert.equal(equipResult.status,409);assert.equal((await equipResult.json()).error,'encounter_active');
}));

test('equipment endpoints enforce authentication, ownership, origin, method and exact payloads',()=>fixture(async({call,b})=>{
 const c=await makeCharacter(call,'OwnedGear');
 assert.equal((await call('/api/equipment?characterId='+c.id,undefined,null)).status,401);
 assert.equal((await call('/api/equipment?characterId='+c.id,undefined,b)).status,404);
 assert.equal((await call('/api/equipment/buy',{characterId:c.id,itemId:'camp_iron_weapon',requestId:reqId()},b)).status,404);
 assert.equal((await call('/api/equipment/buy',{characterId:c.id,itemId:'camp_iron_weapon',requestId:reqId()},undefined,{headers:{origin:'https://evil.invalid'}})).status,403);
 assert.equal((await call('/api/equipment/buy',{characterId:c.id,itemId:'camp_iron_weapon',requestId:reqId(),gold:0})).status,400);
 assert.equal((await call('/api/equipment/buy',undefined,undefined,{method:'GET'})).status,405);
}));

test('Ring and Necklace bonuses are server-applied to character stats and maximum Mana',()=>fixture(async({db,call})=>{
 const c=await makeCharacter(call,'AccessoryHero','assassin');db.prepare('UPDATE characters SET gold=1000 WHERE id=?').run(c.id);
 for(const id of ['camp_silver_ring','camp_amber_pendant'])assert.equal((await buy(call,c,id)).r.status,200);
 let state=(await (await call('/api/equipment?characterId='+c.id)).json()).equipment;
 for(const item of state.inventory)assert.equal((await call('/api/equipment/equip',{characterId:c.id,itemInstanceId:item.instanceId,requestId:reqId()})).status,200);
 const roster=(await (await call('/api/characters')).json()).characters.find(x=>x.id===c.id);
 assert.equal(roster.stats.dexterity,roster.baseStats.dexterity+1);assert.equal(roster.stats.intelligence,roster.baseStats.intelligence+1);
 assert.equal(roster.stats.maxMana,roster.baseStats.maxMana+2);
 state=(await (await call('/api/equipment?characterId='+c.id)).json()).equipment;
 assert.equal(state.equipped.find(x=>x.slot==='ring').item.name,'Wayfarer’s Silver Ring');
 assert.equal(state.equipped.find(x=>x.slot==='necklace').item.name,'Amber Focus Pendant');
 assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
}));

test('equipped gear cannot be sold; explicit unequip then sale credits Gold once and stores expensive camp buyback',()=>fixture(async({db,call})=>{
 const c=await makeCharacter(call,'SellHero','assassin');db.prepare('UPDATE characters SET gold=1000 WHERE id=?').run(c.id);
 await buy(call,c,'camp_silver_ring');
 let state=(await (await call('/api/equipment?characterId='+c.id)).json()).equipment;
 const ring=state.inventory.find(x=>x.slot==='ring');
 assert.ok(ring.salePrice>0);assert.ok(ring.repurchasePrice>ring.salePrice*4-1);
 assert.equal((await call('/api/equipment/equip',{characterId:c.id,itemInstanceId:ring.instanceId,requestId:reqId()})).status,200);
 let roster=(await (await call('/api/characters')).json()).characters.find(x=>x.id===c.id);
 assert.equal(roster.stats.dexterity,13);
 const blocked=await call('/api/equipment/sell',{characterId:c.id,itemInstanceId:ring.instanceId,requestId:reqId()});
 assert.equal(blocked.status,409);assert.equal((await blocked.json()).error,'item_equipped');
 assert.equal(db.prepare('SELECT gold FROM characters WHERE id=?').get(c.id).gold,935);
 assert.equal(db.prepare('SELECT count(*) AS n FROM character_equipment WHERE character_id=?').get(c.id).n,1);
 assert.equal(db.prepare('SELECT count(*) AS n FROM equipment_buyback WHERE character_id=?').get(c.id).n,0);
 assert.equal(db.prepare('SELECT count(*) AS n FROM character_items WHERE id=?').get(ring.instanceId).n,1);
 assert.equal((await call('/api/equipment/unequip',{characterId:c.id,slot:'ring',requestId:reqId()})).status,200);
 const body={characterId:c.id,itemInstanceId:ring.instanceId,requestId:reqId()};
 const first=await call('/api/equipment/sell',body),again=await call('/api/equipment/sell',body);
 assert.equal(first.status,200);const sold=await first.json();assert.deepEqual(await again.json(),sold);
 assert.equal(sold.wasEquipped,false);assert.equal(sold.action,'sold');assert.equal(sold.goldEarned,ring.salePrice);
 assert.equal(db.prepare('SELECT gold FROM characters WHERE id=?').get(c.id).gold,1000-65+ring.salePrice);
 assert.equal(db.prepare('SELECT count(*) AS n FROM character_equipment WHERE character_id=? AND slot=\'ring\'').get(c.id).n,0);
 roster=(await (await call('/api/characters')).json()).characters.find(x=>x.id===c.id);
 assert.equal(roster.stats.dexterity,12);
 state=(await (await call('/api/equipment?characterId='+c.id)).json()).equipment;
 assert.equal(state.inventory.some(x=>x.instanceId===ring.instanceId),false);
 assert.equal(state.buyback.length,1);assert.equal(state.buyback[0].name,ring.name);
 assert.equal(state.buyback[0].repurchasePrice,ring.repurchasePrice);
 assert.ok(state.buyback[0].repurchasePrice>state.buyback[0].salePrice*4-1);
 const buybackId=state.buyback[0].buybackId;
 const repurchaseBody={characterId:c.id,buybackId,requestId:reqId()};
 const repurchased=await call('/api/equipment/repurchase',repurchaseBody);
 assert.equal(repurchased.status,200);const result=await repurchased.json();assert.equal(result.action,'repurchased');
 assert.equal(result.goldSpent,ring.repurchasePrice);
 assert.equal(db.prepare('SELECT gold FROM characters WHERE id=?').get(c.id).gold,1000-65+ring.salePrice-ring.repurchasePrice);
 assert.equal(result.equipment.buyback.length,0);
 const restored=result.equipment.inventory.find(x=>x.itemId==='camp_silver_ring');
 assert.ok(restored);assert.equal(restored.equipped,false);
 assert.equal((await call('/api/equipment/repurchase',repurchaseBody)).status,200);
 assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
}));

test('selling and repurchasing enforce ownership, active combat, payload shape and buyback idempotency',()=>fixture(async({db,call,b})=>{
 const c=await makeCharacter(call,'SaleGuard','assassin');db.prepare('UPDATE characters SET gold=500 WHERE id=?').run(c.id);
 await buy(call,c,'camp_iron_weapon');
 let state=(await (await call('/api/equipment?characterId='+c.id)).json()).equipment;
 const item=state.inventory[0];
 assert.equal((await call('/api/equipment/sell',{characterId:c.id,itemInstanceId:item.instanceId,requestId:reqId()},b)).status,404);
 assert.equal((await call('/api/equipment/sell',{characterId:c.id,itemInstanceId:item.instanceId,requestId:reqId(),extra:1})).status,400);
 const sold=await call('/api/equipment/sell',{characterId:c.id,itemInstanceId:item.instanceId,requestId:reqId()});assert.equal(sold.status,200);
 state=(await (await call('/api/equipment?characterId='+c.id)).json()).equipment;
 const buybackId=state.buyback[0].buybackId;
 const start=await call('/api/combat/start',{characterId:c.id,enemyId:'ash_wolf',requestId:reqId()});assert.equal(start.status,201);
 assert.equal((await call('/api/equipment/repurchase',{characterId:c.id,buybackId,requestId:reqId()})).status,409);
 assert.equal((await call('/api/equipment/sell',{characterId:c.id,itemInstanceId:item.instanceId,requestId:reqId()})).status,409);
}));


test('Blacksmith enhancement upgrades stats, renames the item, and persists through sell and repurchase',()=>fixture(async({db,call})=>{
 const c=await makeCharacter(call,'ForgeHero','assassin');db.prepare('UPDATE characters SET gold=4000 WHERE id=?').run(c.id);
 await buy(call,c,'camp_silver_ring');
 let state=(await (await call('/api/equipment?characterId='+c.id)).json()).equipment;
 const ring=state.inventory.find(x=>x.itemId==='camp_silver_ring');
 const enhanced=await call('/api/equipment/enhance',{characterId:c.id,itemInstanceId:ring.instanceId,requestId:reqId()});
 assert.equal(enhanced.status,200);const up=await enhanced.json();assert.equal(up.success,true);assert.equal(up.enhancementLevel,1);
 let current=up.equipment.inventory.find(x=>x.instanceId===ring.instanceId);assert.equal(current.name,'+1 Wayfarer’s Silver Ring');assert.equal(current.bonuses.dexterity,2);assert.equal(current.enhancementLevel,1);
 assert.equal((await call('/api/equipment/equip',{characterId:c.id,itemInstanceId:ring.instanceId,requestId:reqId()})).status,200);
 let roster=(await (await call('/api/characters')).json()).characters.find(x=>x.id===c.id);assert.equal(roster.stats.dexterity,14);
 assert.equal((await call('/api/equipment/unequip',{characterId:c.id,slot:'ring',requestId:reqId()})).status,200);
 assert.equal((await call('/api/equipment/sell',{characterId:c.id,itemInstanceId:ring.instanceId,requestId:reqId()})).status,200);
 state=(await (await call('/api/equipment?characterId='+c.id)).json()).equipment;
 assert.equal(state.buyback[0].enhancementLevel,1);assert.equal(state.buyback[0].name,'+1 Wayfarer’s Silver Ring');
 const rep=await call('/api/equipment/repurchase',{characterId:c.id,buybackId:state.buyback[0].buybackId,requestId:reqId()});
 assert.equal(rep.status,200);current=(await rep.json()).equipment.inventory.find(x=>x.itemId==='camp_silver_ring');
 assert.equal(current.enhancementLevel,1);assert.equal(current.bonuses.dexterity,2);assert.equal(current.name,'+1 Wayfarer’s Silver Ring');
}));

test('Blacksmith failure spends gold but never destroys the item or lowers its enhancement level',()=>{
 let rolls=0;
 return fixture(async({db,call})=>{
  const c=await makeCharacter(call,'RiskHero','assassin');db.prepare('UPDATE characters SET gold=20000 WHERE id=?').run(c.id);
  await buy(call,c,'camp_amber_pendant');
  let state=(await (await call('/api/equipment?characterId='+c.id)).json()).equipment;
  const pendant=state.inventory.find(x=>x.itemId==='camp_amber_pendant');
  for(let i=0;i<12;i++)assert.equal((await call('/api/equipment/enhance',{characterId:c.id,itemInstanceId:pendant.instanceId,requestId:reqId()})).status,200);
  state=(await (await call('/api/equipment?characterId='+c.id)).json()).equipment;
  const before=state.inventory.find(x=>x.instanceId===pendant.instanceId);const beforeGold=db.prepare('SELECT gold FROM characters WHERE id=?').get(c.id).gold;
  const failed=await call('/api/equipment/enhance',{characterId:c.id,itemInstanceId:pendant.instanceId,requestId:reqId()});
  assert.equal(failed.status,200);const outcome=await failed.json();assert.equal(outcome.success,false);assert.equal(outcome.enhancementLevel,12);
  state=(await (await call('/api/equipment?characterId='+c.id)).json()).equipment;
  const after=state.inventory.find(x=>x.instanceId===pendant.instanceId);const afterGold=db.prepare('SELECT gold FROM characters WHERE id=?').get(c.id).gold;
  assert.equal(after.enhancementLevel,12);assert.deepEqual(after.bonuses,before.bonuses);assert.ok(afterGold<beforeGold);assert.ok(after.name.startsWith('+12 '));
 },{rng:()=>++rolls<=12?0:.99});
});

// Regression: authoritative promoted caps, with unchanged no-free-heal behavior.
for(const cls of ['warrior','mage','ranger','assassin','necromancer','paladin']){
 test(`Equipment mutations preserve legitimate ${cls} resources before and after advancement`,async()=>{
  let roll=0;
  await fixture(async({db,call})=>{
   const c=await makeCharacter(call,'CapsHero',cls);
   db.prepare('UPDATE characters SET level=50,gold=100000 WHERE id=?').run(c.id);
   const state=async()=> (await (await call('/api/characters')).json()).characters.find(h=>h.id===c.id).stats;
   const getRaw=()=>db.prepare('SELECT health,mana FROM characters WHERE id=?').get(c.id);
   const full=async()=>{const s=await state();db.prepare('UPDATE characters SET health=?,mana=? WHERE id=?').run(s.maxHealth,s.maxMana,c.id);return getRaw();};
   const mutate=async(action,payload)=>{const req={characterId:c.id,requestId:reqId(),...payload};const r=await call('/api/equipment/'+action,req);assert.equal(r.status,200,await r.clone().text());const result=await r.json();assert.deepEqual(await (await call('/api/equipment/'+action,req)).json(),result);return result;};
   for(const promoted of [false,true]){
    if(promoted){db.prepare('INSERT INTO character_ascension_quests(character_id,base_class_id) VALUES (?,?)').run(c.id,cls);db.prepare('INSERT INTO character_class_advancements(character_id) VALUES (?)').run(c.id);}
    const weapon=(await buy(call,c,'camp_iron_weapon')).result.equipment.inventory.find(i=>i.itemId==='camp_iron_weapon');
    const initial=await full();
    const equip=await mutate('equip',{itemInstanceId:weapon.instanceId});assert.equal(equip.resourceCaps.health,initial.health);assert.equal(equip.resourceCaps.mana,initial.mana);assert.deepEqual(getRaw(),initial);
    roll=0;assert.equal((await mutate('enhance',{itemInstanceId:weapon.instanceId})).success,true);assert.deepEqual(getRaw(),initial);
    roll=.999;assert.equal((await mutate('enhance',{itemInstanceId:weapon.instanceId})).success,false);assert.deepEqual(getRaw(),initial);
    await mutate('unequip',{slot:'weapon'});assert.deepEqual(getRaw(),initial);
    await mutate('sell',{itemInstanceId:weapon.instanceId});assert.deepEqual(getRaw(),initial);
    db.prepare('DELETE FROM equipment_buyback WHERE character_id=?').run(c.id);
   }
   const old=await full();const pendant=(await buy(call,c,'camp_amber_pendant')).result.equipment.inventory.find(i=>i.itemId==='camp_amber_pendant');
   await mutate('equip',{itemInstanceId:pendant.instanceId});assert.deepEqual(getRaw(),old);const higher=await full();assert.ok(higher.mana>old.mana);
   await mutate('unequip',{slot:'necklace'});assert.deepEqual(getRaw(),old);
  },{rng:()=>roll});
 });
}
