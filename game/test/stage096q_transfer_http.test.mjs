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

test('real HTTP transfer preview and confirmation persist exact ranks after server mutation',{timeout:30000},async()=>{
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
  const source=randomUUID(),target=randomUUID();const gearDb=new DatabaseSync(join(dir,'data','ashen-local.sqlite'));
  const insert=gearDb.prepare(`INSERT INTO character_items(id,character_id,item_id,item_name,slot,rarity,source,bonuses_json,enhancement_level) VALUES (?,?,?,?,?,?,?,?,?)`);
  insert.run(source,c.id,'hollowforged_edge','Hollowforged Edge','weapon','epic','trial_tower',JSON.stringify({weaponPower:13,strength:3}),6);
  insert.run(target,c.id,'glacier_tyrants_edge','Glacier Tyrant’s Edge','weapon','legendary','quest',JSON.stringify({weaponPower:15}),0);gearDb.close();
  assert.equal((await call('/api/equipment/equip',{characterId:c.id,itemInstanceId:source,requestId:randomUUID()})).status,200);
  const q=await call('/api/equipment/transfer-quote?'+new URLSearchParams({characterId:c.id,sourceId:source,targetId:target}));assert.equal(q.status,200);const quote=q.value.quote;assert.equal(quote.goldCost,2215);
  const body={characterId:c.id,sourceId:source,targetId:target,quoteId:quote.quoteId,requestId:randomUUID()};const done=await call('/api/equipment/transfer',body);assert.equal(done.status,200);assert.deepEqual(await call('/api/equipment/transfer',body),done);
  const eq=(await call('/api/equipment?characterId='+c.id)).value.equipment;assert.equal(eq.equipped.find(x=>x.slot==='weapon').item.instanceId,target);assert.equal(eq.inventory.find(x=>x.instanceId===source).enhancementLevel,0);assert.equal(eq.inventory.find(x=>x.instanceId===target).enhancementLevel,6);assert.deepEqual(eq.inventory.find(x=>x.instanceId===target).bonuses,{weaponPower:21,strength:1});assert.equal((await call('/api/characters')).value.characters[0].gold,10000-2215);
  const client=await (await fetch(origin+'/app.js')).text();assert.match(client,/renderEnhancementTransfer/);assert.match(client,/transfer-quote/);assert.match(client,/they do not carry over automatically/);
 }finally{if(child&&child.exitCode===null){const done=once(child,'exit');child.kill();await done;}rmSync(dir,{recursive:true,force:true});}
});
