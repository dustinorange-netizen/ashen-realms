import test from 'node:test';
import assert from 'node:assert/strict';
import {cpSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {randomUUID} from 'node:crypto';
import {once} from 'node:events';
import {DatabaseSync} from 'node:sqlite';
import {setTimeout as delay} from 'node:timers/promises';

test('real HTTP star ascension, replay, equipped stats, and buyback persistence',{timeout:30000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ashen-http-'));let child;
 try{
  for(const part of ['src','public','migrations'])cpSync(new URL('../'+part,import.meta.url),join(dir,part),{recursive:true});
  const socket=createServer();socket.listen(0,'127.0.0.1');await once(socket,'listening');const port=socket.address().port;await new Promise(resolve=>socket.close(resolve));
  child=spawn(process.execPath,[join(dir,'src','server.mjs')],{env:{...process.env,ASHEN_LOCAL_PORT:String(port)},stdio:['ignore','pipe','pipe']});let output='';child.stdout.on('data',chunk=>output+=chunk);child.stderr.on('data',chunk=>output+=chunk);
  const origin=`http://127.0.0.1:${port}`;let ready=false;
  for(let i=0;i<100;i++){try{ready=(await fetch(origin+'/api/health')).ok;}catch{}if(ready)break;if(child.exitCode!==null)break;await delay(80);}
  assert.ok(ready,output);let cookie='';
  const call=async(path,body)=>{const r=await fetch(origin+path,{method:body?'POST':'GET',headers:{...(cookie?{cookie}:{}),...(body?{origin,'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];const raw=await r.text();let value;try{value=JSON.parse(raw);}catch{assert.fail(`Non-JSON ${path}: ${r.status} ${raw}`);}return {status:r.status,value};};
  const creds={username:'forge_test',password:'OnlyForTest123456'};
  assert.equal((await call('/api/auth/register',creds)).status,201);
  assert.equal((await call('/api/auth/login',creds)).status,200);
  const {value:{character:c}}=await call('/api/characters',{name:'ForgeHero',classId:'assassin'});
  const db=new DatabaseSync(join(dir,'data','ashen-local.sqlite'));db.prepare('UPDATE characters SET gold=10000 WHERE id=?').run(c.id);db.close();
  const item=randomUUID(),gearDb=new DatabaseSync(join(dir,'data','ashen-local.sqlite'));
  gearDb.prepare(`INSERT INTO character_items(id,character_id,item_id,item_name,slot,rarity,source,bonuses_json,enhancement_level) VALUES (?,?,?,?,?,?,?,?,?)`).run(item,c.id,'hollowforged_edge','Hollowforged Edge','weapon','epic','trial_tower',JSON.stringify({weaponPower:13,strength:3}),6);
  const addWin=gearDb.prepare(`INSERT INTO combat_encounters(id,start_request_id,character_id,enemy_id,enemy_name,enemy_level,enemy_health,enemy_max_health,enemy_attack,enemy_defense,enemy_evasion,xp_reward,gold_reward,status,area_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,'victory','demon_trials')`);
  for(let i=0;i<4;i++)addWin.run(randomUUID(),randomUUID(),c.id,'demon_ashmaw','Ashmaw Demon',86,0,13200,305,128,.09,0,0);
  gearDb.close();
  const body={characterId:c.id,itemInstanceId:item,expectedStarRank:0,requestId:randomUUID()};
  const done=await call('/api/equipment/star-ascend',body);assert.equal(done.status,200,JSON.stringify(done));assert.deepEqual(await call('/api/equipment/star-ascend',body),done);
  const stale=await call('/api/equipment/star-ascend',{...body,requestId:randomUUID()});assert.equal(stale.status,409);
  let eq=(await call('/api/equipment?characterId='+c.id)).value.equipment;assert.equal(eq.starMaterials.available,1);assert.equal(eq.inventory.find(x=>x.instanceId===item).ascensionStars,1);assert.deepEqual(eq.inventory.find(x=>x.instanceId===item).bonuses,{weaponPower:16,strength:5});
  assert.equal((await call('/api/equipment/equip',{characterId:c.id,itemInstanceId:item,requestId:randomUUID()})).status,200);
  assert.equal((await call('/api/equipment/unequip',{characterId:c.id,slot:'weapon',requestId:randomUUID()})).status,200);
  const sold=await call('/api/equipment/sell',{characterId:c.id,itemInstanceId:item,requestId:randomUUID()});assert.equal(sold.status,200);const entry=sold.value.equipment.buyback.find(x=>x.itemId==='hollowforged_edge');assert.equal(entry.ascensionStars,1);
  const back=await call('/api/equipment/repurchase',{characterId:c.id,buybackId:entry.buybackId,requestId:randomUUID()});assert.equal(back.status,200);eq=back.value.equipment;assert.equal(eq.inventory.find(x=>x.instanceId===back.value.itemInstanceId).ascensionStars,1);assert.equal(eq.starMaterials.spent,5);
 }finally{if(child&&child.exitCode===null){const done=once(child,'exit');child.kill();await done;}rmSync(dir,{recursive:true,force:true});}
});
