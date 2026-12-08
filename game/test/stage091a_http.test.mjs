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

test('real HTTP server accepts enhancement, persists Gold/stats, rejects replay and protects equipped gear',{timeout:30000},async()=>{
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
  const bought=await call('/api/equipment/buy',{characterId:c.id,itemId:'camp_iron_weapon',requestId:randomUUID()});assert.equal(bought.status,200);
  const item=bought.value.equipment.inventory[0];const body={characterId:c.id,itemInstanceId:item.instanceId,requestId:randomUUID()};
  assert.equal((await call('/api/equipment/equip',{...body,requestId:randomUUID()})).status,200);
  const upgraded=await call('/api/equipment/enhance',body);assert.equal(upgraded.status,200);assert.equal(upgraded.value.success,true);assert.equal(upgraded.value.enhancementLevel,1);assert.equal(upgraded.value.equipment.inventory[0].bonuses.weaponPower,3);
  const again=await call('/api/equipment/enhance',body);assert.deepEqual(again,upgraded);
  const roster=(await call('/api/characters')).value.characters[0];assert.equal(roster.gold,10000-75-upgraded.value.goldSpent);assert.equal(roster.stats.weaponPower,3);
  assert.equal((await call('/api/equipment/sell',{...body,requestId:randomUUID()})).status,409);
  assert.equal((await call('/api/equipment/enhance',{...body,requestId:randomUUID(),gold:0})).status,400);
  const second=await call('/api/equipment/enhance',{...body,requestId:randomUUID()});assert.equal(second.status,200);assert.equal(second.value.enhancementLevel,second.value.success?2:1);
  const persisted=(await call('/api/equipment?characterId='+c.id)).value.equipment.inventory[0];assert.equal(persisted.enhancementLevel,second.value.enhancementLevel);
  const socketRequest={...body,gemId:'ember_ruby',stars:3,expectedGemId:null,expectedStars:null,requestId:randomUUID()};
  assert.equal((await call('/api/equipment/socket',socketRequest)).value.error,'socket_locked');
  const forgeDb=new DatabaseSync(join(dir,'data','ashen-local.sqlite'));
  forgeDb.prepare('UPDATE character_items SET enhancement_level=3 WHERE id=?').run(item.instanceId);
  forgeDb.prepare('INSERT INTO character_gems(character_id,gem_id,stars,quantity) VALUES (?,?,3,1)').run(c.id,'ember_ruby');
  forgeDb.close();
  assert.equal((await call('/api/equipment/socket',{...socketRequest,gemId:'ward_jade'})).value.error,'invalid_gem');
  const stateBeforeSocket=(await call('/api/characters')).value.characters[0];
  const socketed=await call('/api/equipment/socket',socketRequest);
  assert.equal(socketed.status,200);
  assert.deepEqual(await call('/api/equipment/socket',socketRequest),socketed);
  assert.equal(socketed.value.equipment.inventory[0].socket.gemId,'ember_ruby');
  const socketedHero=(await call('/api/characters')).value.characters[0];
  assert.equal(socketedHero.gold,stateBeforeSocket.gold);
  assert.equal(socketedHero.stats.weaponPower,stateBeforeSocket.stats.weaponPower+7);
  assert.equal((await call('/api/equipment/socket',{...socketRequest,requestId:randomUUID()})).value.error,'stale_socket');
  assert.equal((await call('/api/equipment/unequip',{characterId:c.id,slot:'weapon',requestId:randomUUID()})).status,200);
  const sale=await call('/api/equipment/sell',{...body,requestId:randomUUID()});
  assert.equal(sale.status,200);
  const buyback=sale.value.equipment.buyback[0];
  assert.equal(buyback.socket.gemId,'ember_ruby');
  const purchase=await call('/api/equipment/repurchase',{characterId:c.id,buybackId:buyback.buybackId,requestId:randomUUID()});
  assert.equal(purchase.status,200);
  const restored=purchase.value.equipment.inventory[0];
  assert.equal(restored.socket.gemId,'ember_ruby');assert.equal(restored.socket.stars,3);
  const remove=await call('/api/equipment/socket',{characterId:c.id,itemInstanceId:restored.instanceId,gemId:null,stars:null,expectedGemId:'ember_ruby',expectedStars:3,requestId:randomUUID()});
  assert.equal(remove.status,200);
  assert.equal(remove.value.goldSpent,0);
  assert.equal(remove.value.equipment.inventory[0].socket.gemId,null);assert.equal(remove.value.equipment.gems.items.find(g=>g.gemId==='ember_ruby'&&g.stars===3).quantity,1);
  const potionBuy={characterId:c.id,potionId:'mana',quantity:5,requestId:randomUUID()};const potions=await call('/api/combat/potion-buy',potionBuy);assert.equal(potions.status,200);assert.deepEqual(await call('/api/combat/potion-buy',potionBuy),potions);
  assert.equal((await fetch(origin+'/art/potion-mana.svg')).status,200);
  assert.equal((await fetch(origin+'/art/potion-health.svg')).status,200);
  const hpBuy=await call('/api/combat/potion-buy',{characterId:c.id,potionId:'health',quantity:1,requestId:randomUUID()});assert.equal(hpBuy.status,200);assert.equal(hpBuy.value.potions.items.find(x=>x.id==='health').quantity,1);
  const db2=new DatabaseSync(join(dir,'data','ashen-local.sqlite'));db2.prepare('UPDATE characters SET mana=1,health=50 WHERE id=?').run(c.id);db2.close();
  const started=await call('/api/combat/start',{characterId:c.id,enemyId:'ash_wolf',requestId:randomUUID()});assert.equal(started.status,201);
  const drink={characterId:c.id,encounterId:started.value.encounter.id,expectedTurn:0,action:'potion',potionId:'mana',requestId:randomUUID()};assert.equal((await call('/api/combat/action',drink)).status,429);await delay(850);const used=await call('/api/combat/action',drink);assert.equal(used.status,200);assert.equal(used.value.encounter.turn,1);assert.deepEqual(await call('/api/combat/action',drink),used);
  const overview=await call('/api/combat?characterId='+c.id);assert.equal(overview.value.potions.remaining,1);assert.equal(overview.value.potions.items.find(x=>x.id==='mana').quantity,4);
  const hpDrink={...drink,expectedTurn:1,potionId:'health',requestId:randomUUID()};await delay(850);const hpUsed=await call('/api/combat/action',hpDrink);assert.equal(hpUsed.status,200);assert.equal(hpUsed.value.encounter.turn,2);assert.deepEqual(await call('/api/combat/action',hpDrink),hpUsed);
  const after=(await call('/api/combat?characterId='+c.id)).value;assert.equal(after.potions.remaining,0);assert.equal(after.potions.items.find(x=>x.id==='health').quantity,0);assert.ok(after.character.stats.health>overview.value.character.stats.health);
  await delay(850);const third=await call('/api/combat/action',{...drink,expectedTurn:2,requestId:randomUUID()});assert.equal(third.status,409);assert.equal(third.value.error,'potion_battle_limit');
  // Seed a pending check in this disposable test database; verify the real HTTP body route.
  const db3=new DatabaseSync(join(dir,'data','ashen-local.sqlite'));const challenge={id:randomUUID(),prompt:'Select the Ruby gem.',choices:[{label:'Ruby',id:randomUUID()},{label:'Sapphire',id:randomUUID()},{label:'Emerald',id:randomUUID()},{label:'Amethyst',id:randomUUID()}]};challenge.answer=challenge.choices[0].id;db3.prepare('UPDATE account_fair_play SET challenge_json=?').run(JSON.stringify(challenge));db3.close();
  const pending=(await call('/api/combat?characterId='+c.id)).value.fairPlay.challenge;assert.equal(pending.id,challenge.id);assert.equal(pending.answer,undefined);const verification={characterId:c.id,challengeId:pending.id,choiceId:pending.choices[0].id,requestId:randomUUID()};const verified=await call('/api/combat/activity-check',verification);assert.equal(verified.status,200);assert.equal(verified.value.fairPlay.challenge,null);assert.deepEqual(await call('/api/combat/activity-check',verification),verified);


 }finally{if(child&&child.exitCode===null){const done=once(child,'exit');child.kill();await done;}rmSync(dir,{recursive:true,force:true});}
});
