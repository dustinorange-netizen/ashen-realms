import test from 'node:test';
import assert from 'node:assert/strict';
import {cpSync,mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {randomUUID} from 'node:crypto';
import {once} from 'node:events';
import {DatabaseSync} from 'node:sqlite';
import {setTimeout as delay} from 'node:timers/promises';
import {runInNewContext} from 'node:vm';
const app=readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
test('Delete confirmation requires exact case-sensitive name, checkbox, and no pending deletion',()=>{
 const els={'delete-hero-submit':{},'delete-hero-name':{value:''},'delete-hero-ack':{checked:false}};
 const ctx={$:id=>els[id],deleteTarget:{name:'TestHero'},deletingHero:false};
 const update=runInNewContext(app.slice(app.indexOf('function updateDeleteConfirmation('),app.indexOf("$('manage-hero').addEventListener"))+'\nupdateDeleteConfirmation',ctx);
 update();assert.equal(els['delete-hero-submit'].disabled,true);
 els['delete-hero-name'].value='testhero';els['delete-hero-ack'].checked=true;update();assert.equal(els['delete-hero-submit'].disabled,true);
 els['delete-hero-name'].value='TestHero';els['delete-hero-ack'].checked=false;update();assert.equal(els['delete-hero-submit'].disabled,true);
 els['delete-hero-ack'].checked=true;update();assert.equal(els['delete-hero-submit'].disabled,false);
 ctx.deletingHero=true;update();assert.equal(els['delete-hero-submit'].disabled,true);
 assert.match(app,/if\(!confirm\(`Final confirmation:/);
});
test('Live deletion is scoped to owned hero, clears dependencies, rejects stale mutations and frees slot/name; new Tower art served',{timeout:30000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ashen-delete-'));let child,db;
 try{
 for(const part of ['src','public','migrations'])cpSync(new URL('../'+part,import.meta.url),join(dir,part),{recursive:true});
 const socket=createServer();socket.listen(0,'127.0.0.1');await once(socket,'listening');const port=socket.address().port;await new Promise(r=>socket.close(r));
 child=spawn(process.execPath,[join(dir,'src','server.mjs')],{env:{...process.env,ASHEN_LOCAL_PORT:String(port)},stdio:['ignore','pipe','pipe']});let output='';child.stdout.on('data',c=>output+=c);child.stderr.on('data',c=>output+=c);
 const origin=`http://127.0.0.1:${port}`;let ready=false;for(let i=0;i<100;i++){try{ready=(await fetch(origin+'/api/health')).ok;}catch{}if(ready||child.exitCode!==null)break;await delay(80);}assert.ok(ready,output);
 let cookie='';const call=async(path,body,auth=cookie,originHeader=origin)=>{const res=await fetch(origin+path,{method:body===undefined?'GET':'POST',headers:{...(auth?{cookie:auth}:{}),...(body===undefined?{}:{origin:originHeader,'content-type':'application/json'})},...(body===undefined?{}:{body:JSON.stringify(body)})});if(res.headers.has('set-cookie'))cookie=res.headers.get('set-cookie').split(';')[0];return {status:res.status,data:await res.json()};};
 const login=async(username)=>{const creds={username,password:'TestPassword123456'};assert.equal((await call('/api/auth/register',creds,'')).status,201);assert.equal((await call('/api/auth/login',creds,'')).status,200);return cookie;};
 const owner=await login('delete_owner');const create=async(name)=>{const r=await call('/api/characters',{name,classId:'warrior'},owner);assert.equal(r.status,201);return r.data.character;};
 const a=await create('RemoveHero'),b=await create('KeepHero'),c=await create('ThirdHero');
 db=new DatabaseSync(join(dir,'data','ashen-local.sqlite'));db.exec('PRAGMA foreign_keys=ON');
 const starts=new Map(),buys=new Map();
 for(const h of [a,b]){
 db.prepare('UPDATE characters SET gold=10000,health=50 WHERE id=?').run(h.id);
 const buy={characterId:h.id,itemId:'camp_iron_weapon',requestId:randomUUID()};buys.set(h.id,buy);const item=await call('/api/equipment/buy',buy,owner);assert.equal(item.status,200);
 assert.equal((await call('/api/equipment/equip',{characterId:h.id,itemInstanceId:item.data.equipment.inventory[0].instanceId,requestId:randomUUID()},owner)).status,200);
 assert.equal((await call('/api/equipment/buy',{characterId:h.id,itemId:'camp_scout_helm',requestId:randomUUID()},owner)).status,200);
 const inventory=(await call('/api/equipment?characterId='+h.id,undefined,owner)).data.equipment.inventory;assert.equal((await call('/api/equipment/sell',{characterId:h.id,itemInstanceId:inventory.find(i=>i.slot==='helmet').instanceId,requestId:randomUUID()},owner)).status,200);
 assert.equal((await call('/api/combat/potion-buy',{characterId:h.id,potionId:'health',quantity:5,requestId:randomUUID()},owner)).status,200);
 await delay(850);
 const start={characterId:h.id,enemyId:'ash_wolf',requestId:randomUUID()};starts.set(h.id,start);const fight=await call('/api/combat/start',start,owner);assert.equal(fight.status,201);
 await delay(850);
 assert.equal((await call('/api/combat/action',{characterId:h.id,encounterId:fight.data.encounter.id,expectedTurn:0,action:'potion',potionId:'health',requestId:randomUUID()},owner)).status,200);
 }
 const other=await login('delete_other');const body={characterId:a.id,confirmName:a.name,confirmDelete:true};
 assert.equal((await call('/api/characters/delete',body,'')).status,401);
 assert.equal((await call('/api/characters/delete',body,other)).status,404);
 assert.equal((await call('/api/characters/delete',body,owner,'https://evil.invalid')).status,403);
 assert.equal((await call('/api/characters/delete',{...body,confirmName:'removehero'},owner)).status,400);
 assert.equal((await call('/api/characters/delete',{...body,confirmDelete:false},owner)).status,400);
 assert.equal((await call('/api/characters/delete',undefined,owner)).status,405);
 const tables=['characters','character_equipment','character_items','equipment_buyback','character_consumables','combat_encounters'];
 const snapshot=id=>Object.fromEntries(tables.map(t=>[t,db.prepare(`SELECT * FROM ${t} WHERE ${t==='characters'?'id':'character_id'}=? ORDER BY rowid`).all(id)]));
 const beforeB=snapshot(b.id),beforeC=snapshot(c.id);const encounterA=snapshot(a.id).combat_encounters[0].id;const encounterB=beforeB.combat_encounters[0].id;
 assert.ok(db.prepare('SELECT used FROM encounter_potion_usage WHERE encounter_id=?').get(encounterA));
 assert.equal((await call('/api/characters/delete',body,owner)).status,200);
 assert.ok(Object.values(snapshot(a.id)).every(r=>r.length===0));assert.equal(db.prepare('SELECT used FROM encounter_potion_usage WHERE encounter_id=?').get(encounterA),undefined);
 assert.deepEqual(snapshot(b.id),beforeB);assert.deepEqual(snapshot(c.id),beforeC);assert.equal(db.prepare('SELECT used FROM encounter_potion_usage WHERE encounter_id=?').get(encounterB).used,1);
 assert.equal((await call('/api/combat/start',starts.get(a.id),owner)).status,404);assert.equal((await call('/api/equipment/buy',buys.get(a.id),owner)).status,404);assert.equal((await call('/api/characters/delete',body,owner)).status,404);
 assert.equal((await call('/api/characters',undefined,owner)).data.characters.length,2);const replacement=await create('RemoveHero');assert.notEqual(replacement.id,a.id);assert.equal(replacement.level,1);
 assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
 for(const id of ['tower_hollow_sentry','tower_veil_weaver','tower_ossuary_hound','tower_rune_carver','tower_hollow_inquisitor']){const path=`/art/mob-${id}-premium.webp`;const r=await fetch(origin+path);assert.equal(r.status,200);assert.deepEqual(Buffer.from(await r.arrayBuffer()),readFileSync(join(dir,'public',path)));}
 }finally{db?.close();if(child&&child.exitCode===null){const done=once(child,'exit');child.kill();await done;}rmSync(dir,{recursive:true,force:true});}
});
