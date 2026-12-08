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

import {gemTypes,grantLooseGems} from '../src/gems.mjs';
const transfer='/api/equipment/transfer';
const quotePath=(c,s,t)=>'/api/equipment/transfer-quote?'+new URLSearchParams({characterId:c.id,sourceId:s,targetId:t});
const request=(c,q)=>({characterId:c.id,sourceId:q.sourceId,targetId:q.targetId,quoteId:q.quoteId,requestId:reqId()});
const add=(db,c,slot,rarity,name,bonuses,rank,legacy=null)=>{const id=reqId();db.prepare(`INSERT INTO character_items(id,character_id,item_id,item_name,slot,rarity,source,bonuses_json,enhancement_level,gem_id) VALUES (?,?,?,?,?,?,?,?,?,?)`).run(id,c.id,name,name,slot,rarity,'camp_store',JSON.stringify(bonuses),rank,legacy);return id;};
const equip=(call,c,id)=>call('/api/equipment/equip',{characterId:c.id,itemInstanceId:id,requestId:reqId()});
const gold=(db,c)=>db.prepare('SELECT gold FROM characters WHERE id=?').get(c.id).gold;
const row=(db,id)=>db.prepare('SELECT * FROM character_items WHERE id=?').get(id);
const qty=(db,c,id,stars)=>db.prepare('SELECT quantity FROM character_gems WHERE character_id=? AND gem_id=? AND stars=?').get(c.id,id,stars)?.quantity??0;
async function quote(call,c,s,t){const r=await call(quotePath(c,s,t));assert.equal(r.status,200);return (await r.json()).quote;}
test('Dusahri weapon example: server quote transfers +6 to Legendary, returns legacy Ruby, auto-equips and charges once',()=>fixture(async({db,call})=>{
 const c=await makeCharacter(call,'Dusahri');db.prepare('UPDATE characters SET level=45,gold=10000 WHERE id=?').run(c.id);
 const s=add(db,c,'weapon','epic','Hollowforged Edge',{weaponPower:13,strength:3},6,'ember_ruby'),t=add(db,c,'weapon','legendary','Glacier Tyrant’s Edge',{weaponPower:15},0);
 assert.equal((await equip(call,c,s)).status,200);const q=await quote(call,c,s,t);assert.deepEqual(q.sourceBonuses,{weaponPower:7,strength:2});assert.deepEqual(q.targetBonuses,{weaponPower:21,strength:1});assert.equal(q.returnedGem.stars,1);assert.equal(q.autoEquip,true);assert.ok(q.goldCost>540);console.log('Dusahri example transfer Gold:',q.goldCost);
 const b=request(c,q),r=await call(transfer,b);assert.equal(r.status,200);const result=await r.json();assert.equal(result.goldSpent,q.goldCost);assert.equal(gold(db,c),10000-q.goldCost);assert.equal(row(db,s).enhancement_level,0);assert.equal(row(db,s).gem_id,null);assert.equal(row(db,t).enhancement_level,6);assert.equal(qty(db,c,'ember_ruby',1),1);assert.equal(result.equipment.equipped.find(x=>x.slot==='weapon').item.instanceId,t);assert.deepEqual(await(await call(transfer,b)).json(),result);assert.equal(gold(db,c),10000-q.goldCost);assert.equal(qty(db,c,'ember_ruby',1),1);assert.equal((await call(transfer,{...b,requestId:reqId()})).status,409);
 assert.equal((await call('/api/equipment/socket',{characterId:c.id,itemInstanceId:t,gemId:'ember_ruby',stars:1,expectedGemId:null,expectedStars:null,requestId:reqId()})).status,200);assert.equal(qty(db,c,'ember_ruby',1),0);
}));
test('Every equipment slot transfers exact +15 increments, returns ranked source gem, preserves destination gem and never grants free resources',()=>fixture(async({db,call})=>{
 const c=await makeCharacter(call,'AllSlots','mage');db.prepare('UPDATE characters SET level=50,gold=1000000 WHERE id=?').run(c.id);
 const keys={weapon:['weaponPower','strength'],helmet:['vitality','intelligence'],armor:['defense','vitality'],boots:['dexterity','vitality'],ring:['dexterity','vitality'],necklace:['intelligence','vitality']};
 for(const gem of gemTypes){const slot=gem.plannedSlot,[key,extra]=keys[slot];const s=add(db,c,slot,'epic','Source '+slot,{[key]:19,[extra]:5},15),t=add(db,c,slot,'epic','Target '+slot,{[key]:10,[extra]:2},3);db.prepare('INSERT INTO ranked_item_gems VALUES (?,?,?)').run(s,gem.id,5);db.prepare('INSERT INTO ranked_item_gems VALUES (?,?,?)').run(t,gem.id,2);
 assert.equal((await equip(call,c,s)).status,200);const before=db.prepare('SELECT health,mana FROM characters WHERE id=?').get(c.id);const q=await quote(call,c,s,t);assert.deepEqual(q.sourceBonuses,{[key]:4,[extra]:2});assert.deepEqual(q.targetBonuses,{[key]:22,[extra]:5});assert.equal(q.goldCost,3375);const r=await call(transfer,request(c,q));assert.equal(r.status,200);assert.equal(qty(db,c,gem.id,5),1);assert.equal(db.prepare('SELECT stars FROM ranked_item_gems WHERE item_id=?').get(t).stars,2);assert.equal(db.prepare('SELECT stars FROM ranked_item_gems WHERE item_id=?').get(s),undefined);const after=db.prepare('SELECT health,mana FROM characters WHERE id=?').get(c.id);assert.ok(after.health<=before.health&&after.mana<=before.mana);assert.deepEqual(JSON.parse(row(db,t).bonuses_json),q.targetBonuses);assert.deepEqual(JSON.parse(row(db,s).bonuses_json),q.sourceBonuses);
 }
}));
test('Transfer rejects wrong slot, equal rank, ownership, forged/stale quote, insufficient Gold and full gem stock atomically',()=>fixture(async({db,call,b})=>{
 const c=await makeCharacter(call,'SafeTransfer');db.prepare('UPDATE characters SET gold=10000 WHERE id=?').run(c.id);const s=add(db,c,'weapon','epic','Source',{weaponPower:9,strength:1},5),t=add(db,c,'weapon','epic','Target',{weaponPower:8},0),bad=add(db,c,'armor','epic','Armor',{defense:5},0),higher=add(db,c,'weapon','epic','Higher',{weaponPower:9,strength:1},5);db.prepare('INSERT INTO ranked_item_gems VALUES (?,?,?)').run(s,'ember_ruby',5);
 assert.equal((await call(quotePath(c,s,bad))).status,400);assert.equal((await call(quotePath(c,s,higher))).status,409);assert.equal((await call(quotePath(c,s,s))).status,400);assert.equal((await call(quotePath(c,s,t),undefined,b)).status,404);const q=await quote(call,c,s,t),body=request(c,q);
 assert.equal((await call(transfer,body,b)).status,404);assert.equal((await call(transfer,{...body,quoteId:'0'.repeat(64)})).status,409);assert.equal((await call(transfer,{...body,goldCost:0})).status,400);
 db.prepare('UPDATE characters SET gold=0 WHERE id=?').run(c.id);assert.equal((await call(transfer,body)).status,409);assert.equal(row(db,s).enhancement_level,5);db.prepare('UPDATE characters SET gold=10000 WHERE id=?').run(c.id);grantLooseGems(db,c.id,'ember_ruby',5,1000000);assert.equal((await call(transfer,body)).status,409);assert.equal(gold(db,c),10000);assert.equal(row(db,t).enhancement_level,0);assert.equal(db.prepare('SELECT stars FROM ranked_item_gems WHERE item_id=?').get(s).stars,5);
 db.prepare('DELETE FROM character_gems WHERE character_id=?').run(c.id);assert.equal((await equip(call,c,s)).status,200);assert.equal((await call(transfer,body)).status,409);const fresh=await quote(call,c,s,t);assert.equal((await call(transfer,request(c,fresh))).status,200);
}));

test('Active combat blocks quote and confirmation; malformed stored rank is refused',()=>fixture(async({db,call})=>{
 const c=await makeCharacter(call,'CombatTransfer');db.prepare('UPDATE characters SET gold=10000 WHERE id=?').run(c.id);const s=add(db,c,'weapon','epic','Source',{weaponPower:9,strength:1},5),t=add(db,c,'weapon','epic','Target',{weaponPower:8},0),invalid=add(db,c,'weapon','epic','Invalid',{weaponPower:1},5);assert.equal((await call(quotePath(c,invalid,t))).status,409);const q=await quote(call,c,s,t);assert.equal((await call('/api/combat/start',{characterId:c.id,enemyId:'ash_wolf',requestId:reqId()})).status,201);assert.equal((await call(quotePath(c,s,t))).status,409);assert.equal((await call(transfer,request(c,q))).status,409);assert.equal(gold(db,c),10000);assert.equal(row(db,s).enhancement_level,5);
}));

import {demonTrialRewards} from '../src/demon-trials.mjs';
test('Transfer preserves actual paid equipment stars, target gem, source gem return and shard ledger; replay does not spend again',()=>fixture(async({db,call})=>{
 const c=await makeCharacter(call,'StarTransfer');db.prepare('UPDATE characters SET gold=10000 WHERE id=?').run(c.id);
 const s=add(db,c,'weapon','epic','Star source',{weaponPower:13,strength:3},6),t=add(db,c,'weapon','legendary','Star target',{weaponPower:15},3);
 const win=db.prepare(`INSERT INTO combat_encounters(id,start_request_id,character_id,enemy_id,enemy_name,enemy_level,enemy_health,enemy_max_health,enemy_attack,enemy_defense,enemy_evasion,xp_reward,gold_reward,status,area_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,'victory','demon_trials')`);
 for(let i=0;i<20;i++)win.run(reqId(),reqId(),c.id,'demon_ashmaw','Ashmaw Demon',86,0,11200,285,116,.05,0,0);
 for(const [id,ranks] of [[s,2],[t,1]])for(let r=0;r<ranks;r++)assert.equal((await call('/api/equipment/star-ascend',{characterId:c.id,itemInstanceId:id,expectedStarRank:r,requestId:reqId()})).status,200);
 db.prepare('INSERT INTO ranked_item_gems VALUES (?,?,?)').run(s,'ember_ruby',3);db.prepare('INSERT INTO ranked_item_gems VALUES (?,?,?)').run(t,'ember_ruby',2);
 assert.equal((await equip(call,c,s)).status,200);const before=demonTrialRewards(db,c.id),beforeGold=gold(db,c);assert.equal(before.spent,20);
 const q=await quote(call,c,s,t),body=request(c,q),r=await call(transfer,body);assert.equal(r.status,200);const result=await r.json();
 assert.equal(row(db,s).ascension_stars,2);assert.equal(row(db,t).ascension_stars,1);assert.equal(row(db,s).enhancement_level,0);assert.equal(row(db,t).enhancement_level,6);
 assert.equal(qty(db,c,'ember_ruby',3),1);assert.equal(db.prepare('SELECT stars FROM ranked_item_gems WHERE item_id=?').get(t).stars,2);assert.equal(db.prepare('SELECT stars FROM ranked_item_gems WHERE item_id=?').get(s),undefined);
 assert.deepEqual(demonTrialRewards(db,c.id),before);assert.equal(gold(db,c),beforeGold-q.goldCost);assert.deepEqual(await (await call(transfer,body)).json(),result);assert.equal(gold(db,c),beforeGold-q.goldCost);assert.deepEqual(demonTrialRewards(db,c.id),before);
}));
