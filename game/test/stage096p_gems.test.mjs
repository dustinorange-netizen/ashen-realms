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

import {gemTypes,grantLooseGems,gemInventory} from '../src/gems.mjs';
import {readdirSync} from 'node:fs';
const fuse=(c,gemId,stars)=>({characterId:c.id,gemId,stars,requestId:reqId()});
const pathFuse='/api/equipment/gem-fuse';
const qty=(db,c,id,stars)=>db.prepare('SELECT quantity FROM character_gems WHERE character_id=? AND gem_id=? AND stars=?').get(c.id,id,stars)?.quantity??0;
test('Six gem families fuse exactly three matching loose gems, preserving other ranks, types, Gold and socketed gear',()=>fixture(async({db,call})=>{
 const c=await makeCharacter(call,'GemHero');db.prepare('UPDATE characters SET gold=1000 WHERE id=?').run(c.id);
 await buy(call,c,'camp_iron_weapon');const item=db.prepare('SELECT id FROM character_items WHERE character_id=?').get(c.id);
 db.prepare("UPDATE character_items SET enhancement_level=3,gem_id='ember_ruby' WHERE id=?").run(item.id);
 for(const g of gemTypes){grantLooseGems(db,c.id,g.id,1,4);grantLooseGems(db,c.id,g.id,2,1);}
 const gold=db.prepare('SELECT gold FROM characters WHERE id=?').get(c.id).gold;
 for(const g of gemTypes){const response=await call(pathFuse,fuse(c,g.id,1));assert.equal(response.status,200);assert.deepEqual((await response.json()).fusion,{gemId:g.id,stars:2,consumed:3,quantity:1});assert.equal(qty(db,c,g.id,1),1);assert.equal(qty(db,c,g.id,2),2);}
 assert.equal(db.prepare('SELECT gold FROM characters WHERE id=?').get(c.id).gold,gold);assert.equal(db.prepare('SELECT gem_id FROM character_items WHERE id=?').get(item.id).gem_id,'ember_ruby');
 const overview=(await (await call('/api/equipment?characterId='+c.id)).json()).equipment;assert.equal(overview.gems.items.length,12);assert.equal(overview.gems.rewardSourceAvailable,true);
}));
test('Fusion consumes exactly 81 base gems for one five-star gem; cannot exceed the cap',()=>fixture(async({db,call})=>{
 const c=await makeCharacter(call,'RankHero');grantLooseGems(db,c.id,'ember_ruby',1,81);
 for(let stars=1;stars<=4;stars++)for(let n=0;n<3**(4-stars);n++){const r=await call(pathFuse,fuse(c,'ember_ruby',stars));assert.equal(r.status,200);}
 assert.deepEqual(gemInventory(db,c.id).items,[{gemId:'ember_ruby',stars:5,quantity:1,canFuse:false}]);
 const max=await call(pathFuse,fuse(c,'ember_ruby',5));assert.equal(max.status,409);assert.equal((await max.json()).error,'gem_max_rank');
}));
test('Fusion rejects insufficient or mixed gems, invalid ranks, foreign characters, origin and unauthenticated requests, and active battles',()=>fixture(async({db,call,a,b})=>{
 const c=await makeCharacter(call,'SecureGem'),other=await makeCharacter(call,'SiblingGem');grantLooseGems(db,c.id,'ward_jade',1,2);grantLooseGems(db,c.id,'ward_jade',2,1);grantLooseGems(db,c.id,'ember_ruby',1,1);grantLooseGems(db,other.id,'ward_jade',1,3);
 const before=gemInventory(db,c.id).items;
 for(const [body,status] of [[fuse(c,'ward_jade',1),409],[fuse(c,'ward_jade',2),409],[fuse(c,'invalid',1),400],[fuse(c,'ward_jade',0),400],[fuse(c,'ward_jade',1.5),400],[{...fuse(c,'ward_jade',1),quantity:99},400]])assert.equal((await call(pathFuse,body)).status,status);
 assert.equal((await call(pathFuse,fuse(c,'ward_jade',1),b)).status,404);assert.equal((await call(pathFuse,fuse(c,'ward_jade',1),null)).status,401);assert.equal((await call(pathFuse,fuse(c,'ward_jade',1),a,{headers:{origin:'https://example.com'}})).status,403);
 assert.deepEqual(gemInventory(db,c.id).items,before);assert.equal(qty(db,other,'ward_jade',1),3);
 assert.equal((await call('/api/combat/start',{characterId:other.id,enemyId:'ash_wolf',requestId:reqId()})).status,201);assert.equal((await call(pathFuse,fuse(other,'ward_jade',1))).status,409);assert.equal(qty(db,other,'ward_jade',1),3);
}));
test('Fusion receipt replay is idempotent, conflicting payload rejected and failed capacity check preserves input',()=>fixture(async({db,call})=>{
 const c=await makeCharacter(call,'ReplayGem');grantLooseGems(db,c.id,'ward_jade',1,6);const body=fuse(c,'ward_jade',1);
 const first=await call(pathFuse,body);assert.equal(first.status,200);const payload=await first.json();assert.deepEqual(await (await call(pathFuse,body)).json(),payload);assert.equal(qty(db,c,'ward_jade',1),3);assert.equal(qty(db,c,'ward_jade',2),1);
 assert.equal((await call(pathFuse,{...body,gemId:'ember_ruby'})).status,409);
 grantLooseGems(db,c.id,'ward_jade',2,999999);assert.equal((await call(pathFuse,fuse(c,'ward_jade',1))).status,409);assert.equal(qty(db,c,'ward_jade',1),3);assert.equal(qty(db,c,'ward_jade',2),1000000);
 assert.equal((await call('/api/equipment/gem-grant',{characterId:c.id,gemId:'ward_jade',stars:1,requestId:reqId()})).status,404);
}));
test('Schema 32→33 migration preserves existing character, equipment and buyback rows and persists loose gems with deletion cascade',()=>{
 const dir=mkdtempSync(join(tmpdir(),'gem-migrate-')),file=join(dir,'save.sqlite');let db;
 try{db=new DatabaseSync(file);db.exec('PRAGMA foreign_keys=ON');for(const f of readdirSync(new URL('../migrations/',import.meta.url)).sort().filter(f=>/^\d+_.*\.sql$/.test(f)&&Number(f.slice(0,3))<=32))db.exec(readFileSync(new URL('../migrations/'+f,import.meta.url),'utf8'));
 db.exec("INSERT INTO accounts(id) VALUES ('a'); INSERT INTO characters(id,account_id,name,class_id,level,xp,gold,health,mana) VALUES ('hero','a','OldHero','assassin',50,100,500,120,30); INSERT INTO character_items(id,character_id,item_id,item_name,slot,rarity,source,bonuses_json,enhancement_level,gem_id) VALUES ('gear','hero','camp_iron_weapon','Iron','weapon','common','camp_store','{\"weaponPower\":5}',3,'ember_ruby'); INSERT INTO equipment_buyback(id,character_id,item_id,item_name,slot,rarity,source,bonuses_json,enhancement_level,gem_id,sale_price,repurchase_price) VALUES ('sold','hero','camp_iron_weapon','Iron','weapon','common','camp_store','{\"weaponPower\":5}',3,'ember_ruby',20,100)");
 const tables=['characters','character_items','equipment_buyback'];const before=tables.map(t=>db.prepare('SELECT * FROM '+t).all().map(r=>t==='characters'?r:Object.assign(Object.create(null),r,{ascension_stars:0})));db.close();db=openDatabase(file);assert.equal(db.prepare('SELECT max(version) v FROM schema_migrations').get().v,46);assert.deepEqual(tables.map(t=>db.prepare('SELECT * FROM '+t).all()),before);assert.equal(gemInventory(db,'hero').items.length,0);grantLooseGems(db,'hero','ward_jade',3,2);db.close();db=openDatabase(file);assert.equal(gemInventory(db,'hero').items[0].quantity,2);db.prepare('DELETE FROM equipment_buyback WHERE character_id=?').run('hero');db.prepare('DELETE FROM character_items WHERE character_id=?').run('hero');db.prepare('DELETE FROM characters WHERE id=?').run('hero');assert.equal(db.prepare('SELECT count(*) n FROM character_gems').get().n,0);assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
 }finally{try{db?.close()}catch{}rmSync(dir,{recursive:true,force:true});}
});

import {cpSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
test('Live HTTP transport accepts authorized fusion, serves inventory and replays exact receipt',{timeout:30000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ashen-gem-http-'));let child;
 try{for(const part of ['src','public','migrations'])cpSync(new URL('../'+part,import.meta.url),join(dir,part),{recursive:true});
 const socket=createServer();socket.listen(0,'127.0.0.1');await once(socket,'listening');const port=socket.address().port;await new Promise(resolve=>socket.close(resolve));
 child=spawn(process.execPath,[join(dir,'src','server.mjs')],{env:{...process.env,ASHEN_LOCAL_PORT:String(port)},stdio:['ignore','pipe','pipe']});let output='';child.stdout.on('data',c=>output+=c);child.stderr.on('data',c=>output+=c);
 const origin=`http://127.0.0.1:${port}`;let ready=false;for(let i=0;i<100;i++){try{ready=(await fetch(origin+'/api/health')).ok;}catch{}if(ready||child.exitCode!==null)break;await delay(80);}assert.ok(ready,output);
 let cookie='';const call=async(path,body)=>{const r=await fetch(origin+path,{method:body?'POST':'GET',headers:{...(cookie?{cookie}:{}),...(body?{origin,'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];return {status:r.status,data:await r.json()};};
 const creds={username:'gem_fusion_test',password:'OnlyForTest123456'};assert.equal((await call('/api/auth/register',creds)).status,201);assert.equal((await call('/api/auth/login',creds)).status,200);
 const {data:{character:c}}=await call('/api/characters',{name:'LiveGemHero',classId:'mage'});const db=new DatabaseSync(join(dir,'data','ashen-local.sqlite'));try{db.exec('PRAGMA foreign_keys=ON');grantLooseGems(db,c.id,'frost_sapphire',2,3);}finally{db.close();}
 const body=fuse(c,'frost_sapphire',2),response=await call(pathFuse,body);assert.equal(response.status,200);assert.equal(response.data.fusion.stars,3);assert.deepEqual(await call(pathFuse,body),response);const snapshot=(await call('/api/combat?characterId='+c.id)).data.equipment.gems;assert.deepEqual(snapshot.items,[{gemId:'frost_sapphire',stars:3,quantity:1,canFuse:false}]);
 assert.match(await(await fetch(origin+'/app.js?v=095map62')).text(),/function renderGemFusion/);assert.match(await(await fetch(origin+'/')).text(),/0\.9\.5-map\.62/);
 }finally{if(child&&child.exitCode===null){const done=once(child,'exit');child.kill();await done;}rmSync(dir,{recursive:true,force:true});}
});
