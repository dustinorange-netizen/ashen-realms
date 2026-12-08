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

import {gemTypes,grantLooseGems,gemInventory,gemBonus} from '../src/gems.mjs';
import {readdirSync} from 'node:fs';
const fuse=(c,gemId,stars)=>({characterId:c.id,gemId,stars,requestId:reqId()});
const pathFuse='/api/equipment/gem-fuse';
const qty=(db,c,id,stars)=>db.prepare('SELECT quantity FROM character_gems WHERE character_id=? AND gem_id=? AND stars=?').get(c.id,id,stars)?.quantity??0;
const socketPath='/api/equipment/socket';
const bodyFor=(c,item,gemId,stars,expectedGemId=null,expectedStars=null)=>({characterId:c.id,itemInstanceId:item,gemId,stars,expectedGemId,expectedStars,requestId:reqId()});
async function gear(db,call,c,slot){const item=campStoreItems.find(i=>i.slot===slot);const r=await buy(call,c,item.id);assert.equal(r.r.status,200);const id=r.result.equipment.inventory.find(x=>x.itemId===item.id).instanceId;db.prepare('UPDATE character_items SET enhancement_level=3 WHERE id=?').run(id);return id;}
test('All six slots consume earned rank-three gems, apply equipped bonuses, charge no Gold and prevent duplicate consumption',()=>fixture(async({db,call})=>{
 const c=await makeCharacter(call,'SocketHero');db.prepare('UPDATE characters SET gold=10000 WHERE id=?').run(c.id);
 for(const g of gemTypes){const id=await gear(db,call,c,g.plannedSlot);const e=await call('/api/equipment/equip',{characterId:c.id,itemInstanceId:id,requestId:reqId()});assert.equal(e.status,200);const before=(await e.json()).equipment;grantLooseGems(db,c.id,g.id,3,1);const body=bodyFor(c,id,g.id,3);const r=await call(socketPath,body);assert.equal(r.status,200);const result=await r.json();const bonus=gemBonus(g.id,3);assert.equal(result.goldSpent,0);assert.equal(result.equipment.bonuses[bonus.stat],before.bonuses[bonus.stat]+bonus.amount);assert.equal(result.equipment.inventory.find(x=>x.instanceId===id).socket.stars,3);assert.equal(qty(db,c,g.id,3),0);assert.deepEqual(await(await call(socketPath,body)).json(),result);assert.equal(qty(db,c,g.id,3),0);}
}));
test('Socket validates ownership, compatible type, exact rank, enhancement, stale state and combat; rejects old Gold-only requests',()=>fixture(async({db,call,b})=>{
 const c=await makeCharacter(call,'SecureSocket');db.prepare('UPDATE characters SET gold=10000 WHERE id=?').run(c.id);const id=await gear(db,call,c,'weapon');const body=bodyFor(c,id,'ember_ruby',2);grantLooseGems(db,c.id,'ward_jade',2,1);grantLooseGems(db,c.id,'ember_ruby',1,1);
 assert.equal((await call(socketPath,body)).status,409);assert.equal((await call(socketPath,{...body,gemId:'ward_jade'})).status,400);assert.equal((await call(socketPath,{...body,stars:6})).status,400);assert.equal((await call(socketPath,body,b)).status,404);
 const {stars,expectedStars,...old}=body;assert.equal((await call(socketPath,old)).status,400);db.prepare('UPDATE character_items SET enhancement_level=2 WHERE id=?').run(id);assert.equal((await call(socketPath,{...body,stars:1})).status,409);db.prepare('UPDATE character_items SET enhancement_level=3 WHERE id=?').run(id);
 assert.equal((await call(socketPath,bodyFor(c,id,'ember_ruby',1))).status,200);grantLooseGems(db,c.id,'ember_ruby',2,1);assert.equal((await call(socketPath,{...body,expectedGemId:'ember_ruby',expectedStars:2})).status,409);assert.equal(qty(db,c,'ember_ruby',2),1);
 assert.equal((await call(socketPath,bodyFor(c,id,'ember_ruby',2,'ember_ruby',1))).status,200);assert.equal(qty(db,c,'ember_ruby',1),1);assert.equal(qty(db,c,'ember_ruby',2),0);
 assert.equal((await call('/api/combat/start',{characterId:c.id,enemyId:'ash_wolf',requestId:reqId()})).status,201);assert.equal((await call(socketPath,bodyFor(c,id,null,null,'ember_ruby',2))).status,409);
}));
test('Legacy gems become removable rank-one gems; rank-five replacement, buyback and removal conserve gem ownership',()=>fixture(async({db,call})=>{
 const c=await makeCharacter(call,'LegacySocket');db.prepare('UPDATE characters SET gold=10000 WHERE id=?').run(c.id);const id=await gear(db,call,c,'weapon');db.prepare("UPDATE character_items SET gem_id='ember_ruby' WHERE id=?").run(id);grantLooseGems(db,c.id,'ember_ruby',5,1);
 assert.equal((await call(socketPath,bodyFor(c,id,'ember_ruby',5,'ember_ruby',1))).status,200);assert.equal(qty(db,c,'ember_ruby',1),1);assert.equal(qty(db,c,'ember_ruby',5),0);
 const sale=await call('/api/equipment/sell',{characterId:c.id,itemInstanceId:id,requestId:reqId()});assert.equal(sale.status,200);const sold=(await sale.json()).equipment.buyback[0];assert.equal(sold.socket.stars,5);assert.equal(db.prepare('SELECT count(*) n FROM ranked_item_gems').get().n,0);
 const repurchase=await call('/api/equipment/repurchase',{characterId:c.id,buybackId:sold.buybackId,requestId:reqId()});assert.equal(repurchase.status,200);const restored=(await repurchase.json()).equipment.inventory[0];assert.equal(restored.socket.stars,5);assert.equal(db.prepare('SELECT count(*) n FROM ranked_buyback_gems').get().n,0);
 const remove=bodyFor(c,restored.instanceId,null,null,'ember_ruby',5);assert.equal((await call(socketPath,remove)).status,200);assert.equal(qty(db,c,'ember_ruby',5),1);assert.equal((await call(socketPath,remove)).status,200);assert.equal(qty(db,c,'ember_ruby',5),1);
}));
test('Migration 34 to 35 preserves legacy gear and gem stock, enforces exclusive ranked socket constraints, persists and cascades',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ranked-migrate-')),file=join(dir,'save.sqlite');let db;try{db=new DatabaseSync(file);db.exec('PRAGMA foreign_keys=ON');for(const f of readdirSync(new URL('../migrations/',import.meta.url)).sort().filter(f=>f.endsWith('.sql')&&Number(f.slice(0,3))<=34))db.exec(readFileSync(new URL('../migrations/'+f,import.meta.url),'utf8'));
 db.exec(`INSERT INTO accounts(id) VALUES ('a'); INSERT INTO characters(id,account_id,name,class_id,level,xp,gold,health,mana) VALUES ('hero','a','OldHero','assassin',50,100,500,120,30); INSERT INTO character_items(id,character_id,item_id,item_name,slot,rarity,source,bonuses_json,enhancement_level,gem_id) VALUES ('gear','hero','camp_iron_weapon','Iron','weapon','common','camp_store','{"weaponPower":5}',3,'ember_ruby'); INSERT INTO character_gems VALUES ('hero','ward_jade',2,3);`);
 const tables=['characters','character_items','equipment_buyback','character_gems'];const snap=()=>tables.map(t=>db.prepare('SELECT * FROM '+t).all());const before=snap().map((rows,i)=>[1,2].includes(i)?rows.map(r=>Object.assign(Object.create(null),r,{ascension_stars:0})):rows);db.close();db=openDatabase(file);assert.deepEqual(snap(),before);assert.equal(db.prepare('SELECT max(version) v FROM schema_migrations').get().v,46);assert.throws(()=>db.exec("INSERT INTO ranked_item_gems VALUES ('gear','ember_ruby',2)"));db.exec("UPDATE character_items SET gem_id=NULL WHERE id='gear'");assert.throws(()=>db.exec("INSERT INTO ranked_item_gems VALUES ('gear','ward_jade',2)"));db.exec("INSERT INTO ranked_item_gems VALUES ('gear','ember_ruby',2)");assert.throws(()=>db.exec("UPDATE character_items SET gem_id='ember_ruby' WHERE id='gear'"));assert.throws(()=>db.exec("UPDATE character_items SET enhancement_level=2 WHERE id='gear'"));db.close();db=openDatabase(file);assert.equal(db.prepare('SELECT stars FROM ranked_item_gems').get().stars,2);db.exec("DELETE FROM character_items WHERE id='gear'");assert.equal(db.prepare('SELECT count(*) n FROM ranked_item_gems').get().n,0);assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
 }finally{try{db?.close()}catch{}rmSync(dir,{recursive:true,force:true});}
});
test('Vitality and Intelligence sockets update resource maxima without free healing; a full inventory blocks replacement atomically',()=>fixture(async({db,call})=>{
 const c=await makeCharacter(call,'ResourceGem','mage');db.prepare('UPDATE characters SET gold=10000 WHERE id=?').run(c.id);
 const roster=async()=>(await(await call('/api/characters')).json()).characters.find(x=>x.id===c.id);
 for(const [slot,type,cap,current] of [['necklace','vital_amethyst','maxHealth','health'],['helmet','frost_sapphire','maxMana','mana']]){
  const id=await gear(db,call,c,slot);assert.equal((await call('/api/equipment/equip',{characterId:c.id,itemInstanceId:id,requestId:reqId()})).status,200);const before=await roster();grantLooseGems(db,c.id,type,5);
  assert.equal((await call(socketPath,bodyFor(c,id,type,5))).status,200);const after=await roster();assert.ok(after.stats[cap]>before.stats[cap]);assert.equal(after.stats[current],before.stats[current]);db.prepare(`UPDATE characters SET ${current}=? WHERE id=?`).run(after.stats[cap],c.id);
  assert.equal((await call(socketPath,bodyFor(c,id,null,null,type,5))).status,200);assert.equal((await roster()).stats[current],before.stats[cap]);assert.equal(qty(db,c,type,5),1);
 }
 const id=await gear(db,call,c,'weapon');grantLooseGems(db,c.id,'ember_ruby',1);assert.equal((await call(socketPath,bodyFor(c,id,'ember_ruby',1))).status,200);grantLooseGems(db,c.id,'ember_ruby',1,1000000);grantLooseGems(db,c.id,'ember_ruby',2);
 const blocked=await call(socketPath,bodyFor(c,id,'ember_ruby',2,'ember_ruby',1));assert.equal(blocked.status,409);assert.equal(qty(db,c,'ember_ruby',2),1);assert.equal(db.prepare('SELECT stars FROM ranked_item_gems WHERE item_id=?').get(id).stars,1);
}));
