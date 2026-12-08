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
function seed(db,id,token){db.prepare('INSERT INTO accounts(id) VALUES (?)').run(id);db.prepare('INSERT INTO credentials(account_id,username,salt,password_hash) VALUES (?,?,?,?)').run(id,id+'user','0'.repeat(32),'0'.repeat(128));db.prepare('INSERT INTO sessions(token_hash,account_id,expires_at) VALUES (?,?,?)').run(hash(token),id,now+10*86400000);}
async function fixture(fn,options={}){
 const db=openDatabase(':memory:'),a='a'.repeat(64),b='b'.repeat(64);seed(db,'alpha',a);seed(db,'bravo',b);
 const clock=()=>options.now??now,auth=createAuth(db,{clock}),characters=createCharacters(db,{clock}),combat=createCombat(db,{clock,rng:()=>0.5,expandedEnabled:true}),equipment=createEquipment(db,{clock,rng:options.rng??(()=>0.5)});
 const call=(path,body,token=a,opts={})=>{const method=opts.method??(body===undefined?'GET':'POST');const headers={...(token?{cookie:'ashen_session='+token}:{}),...(body===undefined?{}:{origin,'content-type':'application/json'}),...opts.headers};return handle(new Request(origin+path,{method,headers,...(body===undefined?{}:{body:JSON.stringify(body)})}),{origin,auth,characters,combat,equipment,health:()=>true,assets:{}});};
 try{await fn({db,call,a,b});}finally{db.close();}
}
async function makeCharacter(call,name='GearHero',classId='assassin',token){const r=await call('/api/characters',{name,classId},token);assert.equal(r.status,201);return (await r.json()).character;}
const reqId=()=>randomUUID();
async function buy(call,c,itemId,token){const body={characterId:c.id,itemId,requestId:reqId()};const r=await call('/api/equipment/buy',body,token);return {body,r,result:await r.json()};}

import {vaultTiers} from '../src/vault.mjs';
import {gemInventory} from '../src/gems.mjs';
import {readdirSync} from 'node:fs';
const unlock=(db,c)=>{for(const [i,id] of ['ash_wolf','mire_slime','hollow_bandit','thorn_stalker','grave_warden'].entries())db.prepare(`INSERT INTO combat_encounters(id,start_request_id,character_id,enemy_id,enemy_name,enemy_level,enemy_health,enemy_max_health,enemy_attack,enemy_defense,enemy_evasion,xp_reward,gold_reward,status,route_node) VALUES (?,?,?,?,?,1,0,1,0,0,0,0,0,'victory',?)`).run(reqId(),reqId(),c.id,id,id,i+1);};
const start=(c,tier=0)=>({characterId:c.id,areaId:'gemstone_vault',enemyId:vaultTiers[tier].id,requestId:reqId()});
const snapshot=async(call,c)=>(await (await call('/api/combat?characterId='+c.id)).json()).vault;
const act=(c,e,action='attack')=>({characterId:c.id,encounterId:e.id,expectedTurn:e.turn,action,requestId:reqId()});
async function win(db,call,c,e){db.prepare('UPDATE combat_encounters SET enemy_health=1,enemy_defense=0,enemy_evasion=0 WHERE id=?').run(e.id);const body=act(c,e);const r=await call('/api/combat/action',body);assert.equal(r.status,200);const payload=await r.json();assert.equal(payload.encounter.status,'victory');return {body,payload};}
test('Vault requires introductory victories, not level, and rejects tampered inputs/foreign hero',()=>fixture(async({db,call,b})=>{
 const c=await makeCharacter(call,'VaultHero');assert.equal((await snapshot(call,c)).eligible,false);assert.equal((await call('/api/combat/start',start(c))).status,409);unlock(db,c);assert.equal((await snapshot(call,c)).eligible,true);assert.equal(c.level,1);assert.equal((await call('/api/combat/start',start(c,2),b)).status,404);assert.equal((await call('/api/combat/start',{...start(c),enemyId:'ascension_guardian'})).status,400);assert.equal((await call('/api/combat/start',{...start(c),gold:900})).status,400);const r=await call('/api/combat/start',start(c,2));assert.equal(r.status,201);assert.equal((await r.json()).encounter.enemy.id,vaultTiers[2].id);assert.equal((await call('/api/combat/start',start(c))).status,409);
}));
test('Each difficulty earns its listed ranks; two clears shared across all tiers; receipt replay and sibling isolation',()=>fixture(async({db,call})=>{
 for(let tier=0;tier<3;tier++){const c=await makeCharacter(call,'VaultTier'+tier);unlock(db,c);const e=(await (await call('/api/combat/start',start(c,tier))).json()).encounter;const {body,payload}=await win(db,call,c,e);assert.equal(payload.vaultReward.claimed,true);assert.deepEqual(payload.vaultReward.gems.flatMap(g=>Array(g.quantity).fill(g.stars)).sort(),[...vaultTiers[tier].dropRanks].sort());assert.deepEqual(await (await call('/api/combat/action',body)).json(),payload);assert.equal((await call('/api/combat/action',{...body,requestId:reqId()})).status,409);assert.equal((await snapshot(call,c)).remaining,1);const second=(await(await call('/api/combat/start',start(c,(tier+1)%3))).json()).encounter;await win(db,call,c,second);assert.equal((await snapshot(call,c)).remaining,0);assert.equal((await snapshot(call,c)).claimed,true);for(let t=0;t<3;t++)assert.equal((await call('/api/combat/start',start(c,t))).status,409);assert.equal(gemInventory(db,c.id).items.reduce((n,g)=>n+g.quantity,0),vaultTiers[tier].dropRanks.length+vaultTiers[(tier+1)%3].dropRanks.length);}
}));
test('Flee and defeat do not spend the daily reward; UTC midnight credits completion day and allows next-day clear',async()=>{const options={now:Date.parse('2023-11-14T23:59:59Z')};await fixture(async({db,call})=>{
 const c=await makeCharacter(call,'MidnightHero');unlock(db,c);let e=(await(await call('/api/combat/start',start(c))).json()).encounter;const fled=await call('/api/combat/action',act(c,e,'flee'));assert.equal((await fled.json()).encounter.status,'fled');assert.equal((await snapshot(call,c)).claimed,false);
 e=(await(await call('/api/combat/start',start(c,2))).json()).encounter;db.prepare('UPDATE characters SET health=1 WHERE id=?').run(c.id);const defeated=await call('/api/combat/action',act(c,e));assert.equal((await defeated.json()).encounter.status,'defeat');assert.equal((await snapshot(call,c)).claimed,false);assert.equal(gemInventory(db,c.id).items.length,0);assert.equal((await call('/api/combat/recover',{characterId:c.id,requestId:reqId()})).status,200);
 e=(await(await call('/api/combat/start',start(c))).json()).encounter;options.now+=2000;const {payload}=await win(db,call,c,e);assert.equal(payload.vaultReward.day,'2023-11-15');assert.equal((await snapshot(call,c)).remaining,1);options.now+=86400000;assert.equal((await snapshot(call,c)).claimed,false);e=(await(await call('/api/combat/start',start(c))).json()).encounter;await win(db,call,c,e);assert.equal(db.prepare('SELECT count(*) n FROM gemstone_vault_clears').get().n,2);
 },options);});
test('Schema 33→34 preserves active battle, potion usage, cooldowns and gem inventory; ledger persists',()=>{
 const dir=mkdtempSync(join(tmpdir(),'vault-migrate-')),file=join(dir,'save.sqlite');let db;try{db=new DatabaseSync(file);db.exec('PRAGMA foreign_keys=ON');for(const f of readdirSync(new URL('../migrations/',import.meta.url)).filter(f=>f.endsWith('.sql')&&Number(f.slice(0,3))<=33).sort())db.exec(readFileSync(new URL('../migrations/'+f,import.meta.url),'utf8'));db.exec("INSERT INTO accounts(id) VALUES ('a'); INSERT INTO characters(id,account_id,name,class_id,level,health,mana) VALUES ('h','a','Hero','mage',30,100,20); INSERT INTO character_gems VALUES ('h','ward_jade',3,4); INSERT INTO combat_encounters(id,start_request_id,character_id,enemy_id,enemy_name,enemy_level,enemy_health,enemy_max_health,enemy_attack,enemy_defense,enemy_evasion,xp_reward,gold_reward) VALUES ('e','req','h','ash_wolf','Ash Wolf',1,20,44,8,1,0.08,34,11); INSERT INTO encounter_potion_usage VALUES ('e',1); INSERT INTO encounter_ability_cooldowns VALUES ('e','arcane_bolt',5)");const tables=['characters','character_gems','combat_encounters','encounter_potion_usage','encounter_ability_cooldowns'];const snap=()=>tables.map(t=>db.prepare('SELECT * FROM '+t).all());const before=snap();db.close();db=openDatabase(file);assert.deepEqual(snap(),before);assert.equal(db.prepare('SELECT max(version) v FROM schema_migrations').get().v,46);assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');db.prepare("INSERT INTO gemstone_vault_clears VALUES ('h','2023-11-14','example-victory','normal','[]')").run();db.close();db=openDatabase(file);assert.deepEqual(snap(),before);assert.equal(db.prepare('SELECT count(*) n FROM gemstone_vault_clears').get().n,1);
 }finally{try{db?.close()}catch{}rmSync(dir,{recursive:true,force:true});}
});

import {cpSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
test('Live HTTP Vault entry, victory, exact reward replay, daily lock and fusion inventory',{timeout:30000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ashen-vault-http-'));let child;
 try{for(const part of ['src','public','migrations'])cpSync(new URL('../'+part,import.meta.url),join(dir,part),{recursive:true});
 const socket=createServer();socket.listen(0,'127.0.0.1');await once(socket,'listening');const port=socket.address().port;await new Promise(resolve=>socket.close(resolve));
 child=spawn(process.execPath,[join(dir,'src','server.mjs')],{env:{...process.env,ASHEN_LOCAL_PORT:String(port)},stdio:['ignore','pipe','pipe']});let output='';child.stdout.on('data',c=>output+=c);child.stderr.on('data',c=>output+=c);
 const origin=`http://127.0.0.1:${port}`;let ready=false;for(let i=0;i<100;i++){try{ready=(await fetch(origin+'/api/health')).ok;}catch{}if(ready||child.exitCode!==null)break;await delay(80);}assert.ok(ready,output);
 let cookie='';const call=async(path,body)=>{const r=await fetch(origin+path,{method:body?'POST':'GET',headers:{...(cookie?{cookie}:{}),...(body?{origin,'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];return {status:r.status,data:await r.json()};};
 const creds={username:'vault_http_test',password:'OnlyForTest123456'};assert.equal((await call('/api/auth/register',creds)).status,201);assert.equal((await call('/api/auth/login',creds)).status,200);
 const {data:{character:c}}=await call('/api/characters',{name:'LiveVaultHero',classId:'mage'});let db=new DatabaseSync(join(dir,'data','ashen-local.sqlite'));try{db.exec('PRAGMA foreign_keys=ON');unlock(db,c);db.prepare('UPDATE characters SET level=50,health=1000,mana=200 WHERE id=?').run(c.id);}finally{db.close();}
 const startResult=await call('/api/combat/start',start(c,2));assert.equal(startResult.status,201);let e=startResult.data.encounter;db=new DatabaseSync(join(dir,'data','ashen-local.sqlite'));try{db.prepare('UPDATE combat_encounters SET enemy_health=1,enemy_defense=0,enemy_evasion=0 WHERE id=?').run(e.id);}finally{db.close();}
 let body,result;for(let i=0;i<6;i++){await delay(900);body=act(c,e);result=await call('/api/combat/action',body);assert.equal(result.status,200);e=result.data.encounter;if(e.status==='victory')break;}assert.equal(e.status,'victory');assert.equal(result.data.vaultReward.gems.reduce((n,g)=>n+g.quantity,0),6);assert.deepEqual(await call('/api/combat/action',body),result);
 const snapshot=(await call('/api/combat?characterId='+c.id)).data;assert.equal(snapshot.vault.claimed,false);assert.equal(snapshot.vault.remaining,1);assert.equal(snapshot.equipment.gems.items.reduce((n,g)=>n+g.quantity,0),6);await delay(900);const next=await call('/api/combat/start',start(c));assert.equal(next.status,201);const second=next.data.encounter;db=new DatabaseSync(join(dir,'data','ashen-local.sqlite'));try{db.prepare('UPDATE combat_encounters SET enemy_health=1,enemy_defense=0,enemy_evasion=0 WHERE id=?').run(second.id);}finally{db.close();}let secondEncounter=second,won;for(let i=0;i<6;i++){await delay(1000);won=await call('/api/combat/action',act(c,secondEncounter));assert.equal(won.status,200);secondEncounter=won.data.encounter;if(secondEncounter.status==='victory')break;}assert.equal(secondEncounter.status,'victory');await delay(900);assert.equal((await call('/api/combat/start',start(c))).data.error,'vault_daily_claimed');const mail=(await call('/api/combat?characterId='+c.id)).data.mail;const gift=await call('/api/combat/mail-claim',{characterId:c.id,day:mail.day,requestId:reqId()});assert.equal(gift.status,200);assert.equal(gift.data.mail.claimed,true);
 assert.match(await(await fetch(origin+'/app.js?v=095map62')).text(),/function renderGemstoneVault/);assert.match(await(await fetch(origin+'/')).text(),/0\.9\.5-map\.62/);
 }finally{if(child&&child.exitCode===null){const done=once(child,'exit');child.kill();await done;}rmSync(dir,{recursive:true,force:true});}
});

test('Daily potion mail is authenticated, per hero, atomic, replay safe and UTC day bound',()=>fixture(async({db,call,b})=>{
 const c=await makeCharacter(call,'MailHero'),other=await makeCharacter(call,'MailAlt');const state=async(hero=c)=>(await(await call('/api/combat?characterId='+hero.id)).json()).mail;
 const before=await state();assert.equal(before.unread,1);const body={characterId:c.id,day:before.day,requestId:reqId()};const path='/api/combat/mail-claim';
 assert.equal((await call(path,body,b)).status,404);assert.equal((await call(path,{...body,day:'2000-01-01'})).status,409);
 db.prepare('INSERT INTO character_consumables VALUES (?,?,?)').run(c.id,'health',99);assert.equal((await call(path,body)).status,409);assert.equal((await state()).unread,1);assert.equal(db.prepare('SELECT count(*) n FROM daily_potion_mail_claims').get().n,0);
 db.prepare('UPDATE character_consumables SET quantity=98 WHERE character_id=?').run(c.id);const r=await call(path,body);assert.equal(r.status,200);const payload=await r.json();assert.equal(payload.mail.claimed,true);assert.deepEqual(await(await call(path,body)).json(),payload);assert.equal((await call(path,{...body,requestId:reqId()})).status,409);assert.equal((await state(other)).unread,1);assert.deepEqual(db.prepare('SELECT potion_id,quantity FROM character_consumables WHERE character_id=? ORDER BY potion_id').all(c.id).map(x=>[x.potion_id,x.quantity]),[['health',99],['mana',1]]);
}));
test('Schema 35 to 36 retains the earlier daily clear; second allowed, third blocked, next day unaffected',()=>{
 const dir=mkdtempSync(join(tmpdir(),'vault36-')),file=join(dir,'save.sqlite');let db;try{db=new DatabaseSync(file);db.exec('PRAGMA foreign_keys=ON');for(const f of readdirSync(new URL('../migrations/',import.meta.url)).filter(f=>f.endsWith('.sql')&&Number(f.slice(0,3))<=35).sort())db.exec(readFileSync(new URL('../migrations/'+f,import.meta.url),'utf8'));db.exec("INSERT INTO accounts(id) VALUES ('a'); INSERT INTO characters(id,account_id,name,class_id,level,health,mana) VALUES ('h','a','Hero','mage',30,100,20); INSERT INTO gemstone_vault_clears VALUES ('h','2026-12-07','first','normal','[]');");const old=db.prepare('SELECT * FROM gemstone_vault_clears').get();db.close();db=openDatabase(file);assert.deepEqual(db.prepare('SELECT * FROM gemstone_vault_clears').get(),old);db.exec("INSERT INTO gemstone_vault_clears VALUES ('h','2026-12-07','second','elite','[]')");assert.throws(()=>db.exec("INSERT INTO gemstone_vault_clears VALUES ('h','2026-12-07','third','hard','[]')"));db.exec("INSERT INTO gemstone_vault_clears VALUES ('h','2026-12-08','next','hard','[]')");db.close();db=openDatabase(file);assert.equal(db.prepare('SELECT count(*) n FROM gemstone_vault_clears').get().n,3);assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);}
 finally{try{db?.close()}catch{}rmSync(dir,{recursive:true,force:true});}
});
