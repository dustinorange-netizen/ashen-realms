import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID,createHash} from 'node:crypto';
import {mkdtempSync,rmSync,readdirSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {openDatabase} from '../src/db.mjs';
import {createCombat} from '../src/combat.mjs';
import {expandedAreas} from '../src/expanded-areas.mjs';
import {frontierAreas,frontierRoute} from '../src/frontier.mjs';
import {routeNodes} from '../src/route.mjs';
const origin='http://127.0.0.1:8787', now=1700000000000,token='a'.repeat(64),other='b'.repeat(64);
function seed(db){for(const [id,t] of [['a',token],['b',other]]){db.prepare('INSERT INTO accounts(id) VALUES(?)').run(id);db.prepare('INSERT INTO credentials(account_id,username,salt,password_hash) VALUES (?,?,?,?)').run(id,id+'user','0'.repeat(32),'0'.repeat(128));db.prepare('INSERT INTO sessions(token_hash,account_id,expires_at) VALUES (?,?,?)').run(createHash('sha256').update(t).digest('hex'),id,now+60000);}}
function hero(db,account='a',level=49,cls='assassin'){const id=randomUUID();db.prepare('INSERT INTO characters(id,account_id,name,class_id,level,health,mana) VALUES(?,?,?,?,?,100,100)').run(id,account,'Hero'+id.slice(0,8),cls,level);return id;}
function victory(db,id,enemy,area=null,route=null,status='victory'){db.prepare('INSERT INTO combat_encounters(id,start_request_id,character_id,enemy_id,enemy_name,enemy_level,enemy_health,enemy_max_health,enemy_attack,enemy_defense,enemy_evasion,xp_reward,gold_reward,status,area_id,route_node) VALUES(?,?,?,?,?,1,?,10,1,1,0,0,0,?,?,?)').run(randomUUID(),randomUUID(),id,enemy,enemy,status==='active'?10:0,status,area,route);}
function clear(db,id){for(const n of routeNodes)victory(db,id,n.enemyId,null,n.id);for(const a of [...expandedAreas,...frontierAreas.slice(0,3)])for(const e of a.enemies)victory(db,id,e.id,a.id);}
function api(db,enabled=true){const combat=createCombat(db,{clock:()=>now,expandedEnabled:enabled});return (path,body,t=token,originHeader=origin)=>combat(new Request(origin+path,{method:body===undefined?'GET':'POST',headers:{cookie:'ashen_session='+t,...(body===undefined?{}:{origin:originHeader,'content-type':'application/json'})},...(body===undefined?{}:{body:JSON.stringify(body)})}),path.split('?')[0],(payload,status=200)=>new Response(JSON.stringify(payload),{status}));}
const quest=async(call,id)=>(await (await call('/api/combat?characterId='+id)).json()).expanded.beyond.route.find(n=>n.id==='class_advancement').quest;
test('Quest acceptance requires BOTH midpoint and level 50; ownership, exact payload, active combat, replay and optional route remain enforced',async()=>{
 const db=openDatabase(':memory:');try{seed(db);const id=hero(db),sibling=hero(db,'a',50),foreign=hero(db,'b',50),call=api(db),path='/api/combat/ascension-accept',body={characterId:id,requestId:randomUUID()};
 assert.equal((await call(path,body)).status,409);clear(db,id);assert.equal((await quest(call,id)).status,'level_locked');assert.equal((await call(path,body)).status,409);
 db.prepare('UPDATE characters SET level=50 WHERE id=?').run(id);assert.equal((await quest(call,id)).canAccept,true);assert.equal((await call(path,body,other)).status,404);assert.equal((await call(path,body,'')).status,401);assert.equal((await call(path,body,token,'http://evil.example')).status,403);assert.equal((await call(path,{...body,relic:'fake'})).status,400);assert.equal((await api(db,false)(path,body)).status,409);
 victory(db,id,'ash_wolf',null,null,'active');assert.equal((await quest(call,id)).canAccept,false);assert.equal((await call(path,body)).status,409);db.prepare("UPDATE combat_encounters SET status='fled' WHERE character_id=? AND status='active'").run(id);
 const before=db.prepare('SELECT * FROM characters WHERE id=?').get(id);const res=await call(path,body);assert.equal(res.status,200,await res.clone().text());const result=await res.json();assert.equal(result.ascension.accepted,true);assert.equal(result.ascension.bossAvailable,true);assert.equal(result.ascension.advancementAvailable,false);assert.deepEqual(await(await call(path,body)).json(),result);assert.equal((await call(path,{...body,requestId:randomUUID()})).status,409);assert.equal((await call(path,{characterId:sibling,requestId:body.requestId})).status,409);assert.equal((await quest(call,id)).accepted,true);assert.equal((await quest(call,sibling)).accepted,false);assert.equal((await quest(call,sibling)).midpointMet,false);assert.deepEqual(db.prepare('SELECT * FROM characters WHERE id=?').get(id),before);assert.equal(db.prepare('SELECT count(*) n FROM character_items').get().n,0);assert.equal(db.prepare('SELECT count(*) n FROM character_ascension_quests').get().n,1);
 assert.deepEqual(frontierRoute.find(n=>n.id==='ashen_fissures').requires,['winter_citadel']);assert.equal(frontierRoute.find(n=>n.id==='class_advancement').optional,true);assert.equal((await call('/api/combat/ascension-complete',body)).status,400);assert.equal((await call('/api/combat/start',{characterId:sibling,areaId:'class_advancement',enemyId:'ascension_guardian',requestId:randomUUID()})).status,409);
 }finally{db.close();}
});
test('Real schema 27 upgrades additively; acceptance survives reopen and deletion cascades',()=>{const dir=mkdtempSync(join(tmpdir(),'ascension-'));const p=join(dir,'old.sqlite');let db;try{db=new DatabaseSync(p);db.exec('PRAGMA foreign_keys=ON');for(const f of readdirSync(new URL('../migrations/',import.meta.url)).sort().filter(f=>/^0(0[1-9]|1[0-9]|2[0-7])_.*\.sql$/.test(f)))db.exec(readFileSync(new URL('../migrations/'+f,import.meta.url),'utf8'));seed(db);const id=hero(db,'a',50,'paladin');const before=db.prepare('SELECT * FROM characters').all();db.close();db=openDatabase(p);assert.deepEqual(db.prepare('SELECT * FROM characters').all(),before);assert.equal(db.prepare('SELECT max(version) v FROM schema_migrations').get().v,46);assert.equal(db.prepare('SELECT count(*) n FROM character_ascension_quests').get().n,0);db.prepare('INSERT INTO character_ascension_quests(character_id,base_class_id) VALUES (?,?)').run(id,'paladin');db.close();db=openDatabase(p);assert.equal(db.prepare('SELECT base_class_id FROM character_ascension_quests WHERE character_id=?').get(id).base_class_id,'paladin');db.prepare('DELETE FROM characters WHERE id=?').run(id);assert.equal(db.prepare('SELECT count(*) n FROM character_ascension_quests').get().n,0);assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);}finally{try{db?.close();}catch{}rmSync(dir,{recursive:true,force:true});}});

import {guardian,guardianPhase,ascensionRelic} from '../src/ascension.mjs';
test('Guardian phase boundaries and telegraph schedule; six distinct class-bound relics',()=>{
 assert.equal(guardianPhase(5461,7800,3).rank,1);assert.equal(guardianPhase(5460,7800,3).rank,2);assert.equal(guardianPhase(2730,7800,3).rank,3);
 assert.equal(guardianPhase(4000,7800,2).heavy,false);assert.equal(guardianPhase(4000,7800,3).attackName,'Runic Rupture');assert.equal(guardianPhase(2000,7800,3).attackMultiplier,1.55);
 assert.equal(new Set(['assassin','warrior','mage','ranger','necromancer','paladin'].map(c=>ascensionRelic(c).id)).size,6);
});
test('Guardian eligibility, real action phase damage, fleeing/defeat, one-time class relic, receipt replay and isolation',async()=>{
 const db=openDatabase(':memory:');try{seed(db);const id=hero(db,'a',50),sibling=hero(db,'a',50,'mage');clear(db,id);clear(db,sibling);
 const combat=createCombat(db,{clock:()=>now,expandedEnabled:true,rng:()=>0});
 const call=(path,body,t=token)=>combat(new Request(origin+path,{method:body===undefined?'GET':'POST',headers:{cookie:'ashen_session='+t,...(body===undefined?{}:{origin,'content-type':'application/json'})},...(body===undefined?{}:{body:JSON.stringify(body)})}),path.split('?')[0],(payload,status=200)=>new Response(JSON.stringify(payload),{status}));
 const start=()=>({characterId:id,areaId:'class_advancement',enemyId:guardian.id,requestId:randomUUID()});
 assert.equal((await call('/api/combat/start',start())).status,409);
 assert.equal((await call('/api/combat/ascension-accept',{characterId:id,requestId:randomUUID()})).status,200);
 assert.equal((await call('/api/combat/start',start(),other)).status,404);assert.equal((await call('/api/combat/start',{...start(),enemyId:'winter_crown'})).status,400);
 db.prepare('UPDATE characters SET health=1000 WHERE id=?').run(id);
 const b=start(),res=await call('/api/combat/start',b);assert.equal(res.status,201,await res.clone().text());let enc=(await res.json()).encounter;assert.equal(enc.enemy.maxHealth,guardian.health);assert.equal(enc.bossPhase.rank,1);assert.equal((await quest(call,id)).bossAvailable,false);assert.equal((await quest(call,id)).relic,null);
 const action=(action='attack',turn=enc.turn)=>({characterId:id,encounterId:enc.id,expectedTurn:turn,action,requestId:randomUUID()});
 let move=await call('/api/combat/action',action('flee'));assert.equal((await move.json()).encounter.status,'fled');assert.equal((await quest(call,id)).relic,null);
 enc=(await(await call('/api/combat/start',start())).json()).encounter;
 db.prepare('UPDATE characters SET health=1 WHERE id=?').run(id);move=await call('/api/combat/action',action());assert.equal((await move.json()).encounter.status,'defeat');assert.equal((await quest(call,id)).relic,null);
 db.prepare('UPDATE characters SET health=1000 WHERE id=?').run(id);enc=(await(await call('/api/combat/start',start())).json()).encounter;
 // Fixture jumps HP thresholds and resets health only to exercise the real mutation at each phase; not balance proof.
 db.prepare('UPDATE combat_encounters SET enemy_health=3150,turn=2 WHERE id=?').run(enc.id);enc.turn=2;
 let out=await(await call('/api/combat/action',action())).json();enc=out.encounter;assert.equal(enc.bossPhase.rank,2);assert.equal(enc.bossPhase.heavy,true);assert.ok(out.events.some(x=>x.includes('Warning: Runic Rupture')));const before=out.character.stats.health;
 out=await(await call('/api/combat/action',action())).json();enc=out.encounter;assert.ok(out.events.includes('Runic Rupture!'));assert.ok(before-out.character.stats.health>135);
 db.prepare('UPDATE characters SET health=1000 WHERE id=?').run(id);db.prepare('UPDATE combat_encounters SET enemy_health=1500,turn=7 WHERE id=?').run(enc.id);enc.turn=7;
 out=await(await call('/api/combat/action',action())).json();enc=out.encounter;assert.equal(enc.bossPhase.rank,3);assert.ok(out.events.includes('Ascendant Cataclysm!'));
 db.prepare('UPDATE combat_encounters SET enemy_health=1 WHERE id=?').run(enc.id);const final=action();out=await(await call('/api/combat/action',final)).json();assert.equal(out.encounter.status,'victory');assert.equal(out.ascensionReward.name,'Shadow Sigil');assert.equal(out.character.classId,'assassin');assert.deepEqual(await(await call('/api/combat/action',final)).json(),out);assert.equal((await call('/api/combat/action',{...final,requestId:randomUUID()})).status,409);assert.equal((await call('/api/combat/start',start())).status,409);
 const q=await quest(call,id);assert.equal(q.bossDefeated,true);assert.equal(q.advancementAvailable,true);assert.deepEqual(q.relic,out.ascensionReward);assert.equal((await quest(call,sibling)).relic,null);assert.equal(db.prepare("SELECT count(*) n FROM combat_encounters WHERE area_id='class_advancement' AND status='victory'").get().n,1);
 assert.equal(db.prepare('SELECT count(*) n FROM character_items').get().n,0);assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
 }finally{db.close();}
});
test('Schema 28 upgrade retains accepted quests, active encounters, potion usage and cooldowns',()=>{
 const dir=mkdtempSync(join(tmpdir(),'guardian-'));const p=join(dir,'old.sqlite');let db;try{db=new DatabaseSync(p);db.exec('PRAGMA foreign_keys=ON');for(const f of readdirSync(new URL('../migrations/',import.meta.url)).sort().filter(f=>/^0(0[1-9]|1[0-9]|2[0-8])_.*\.sql$/.test(f)))db.exec(readFileSync(new URL('../migrations/'+f,import.meta.url),'utf8'));seed(db);const id=hero(db,'a',50);db.prepare('INSERT INTO character_ascension_quests(character_id,base_class_id) VALUES (?,?)').run(id,'assassin');victory(db,id,'ash_wolf',null,null,'active');const eid=db.prepare('SELECT id FROM combat_encounters').get().id;db.prepare('INSERT INTO encounter_potion_usage VALUES (?,?)').run(eid,1);db.prepare('INSERT INTO encounter_ability_cooldowns VALUES (?,?,?)').run(eid,'veil_cut',3);const tables=['characters','character_ascension_quests','combat_encounters','encounter_potion_usage','encounter_ability_cooldowns'];const snap=()=>tables.map(t=>db.prepare('SELECT * FROM '+t).all());const before=snap();db.close();db=openDatabase(p);assert.deepEqual(snap(),before);assert.equal(db.prepare('SELECT max(version) v FROM schema_migrations').get().v,46);assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);}finally{try{db?.close();}catch{}rmSync(dir,{recursive:true,force:true});}
});

import {cpSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
test('Live HTTP accepts quest, starts Guardian, serves artwork and restores active encounter',{timeout:30000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),'guardian-http-'));let child;
 try{for(const part of ['src','public','migrations'])cpSync(new URL('../'+part,import.meta.url),join(dir,part),{recursive:true});
 const socket=createServer();socket.listen(0,'127.0.0.1');await once(socket,'listening');const port=socket.address().port;await new Promise(resolve=>socket.close(resolve));
 const database=openDatabase(join(dir,'data','ashen-local.sqlite'));seed(database);const id=hero(database,'a',50);clear(database,id);const readyId=hero(database,'a',50,'mage');clear(database,readyId);database.prepare('INSERT INTO character_ascension_quests(character_id,base_class_id) VALUES (?,?)').run(readyId,'mage');victory(database,readyId,guardian.id,'class_advancement');database.prepare('UPDATE characters SET health=1000 WHERE id=?').run(id);database.prepare('UPDATE sessions SET expires_at=?').run(Date.now()+600000);database.close();
 child=spawn(process.execPath,[join(dir,'src','server.mjs')],{env:{...process.env,ASHEN_LOCAL_PORT:String(port)},stdio:['ignore','pipe','pipe']});let log='';child.stdout.on('data',x=>log+=x);child.stderr.on('data',x=>log+=x);const url=`http://127.0.0.1:${port}`;let ready=false;
 for(let i=0;i<100;i++){try{ready=(await fetch(url+'/api/health')).ok;}catch{}if(ready||child.exitCode!==null)break;await delay(80);}assert.ok(ready,log);
 const call=async(path,body)=>{const res=await fetch(url+path,{method:body?'POST':'GET',headers:{cookie:'ashen_session='+token,...(body?{origin:url,'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});return {status:res.status,value:await res.json()};};
 assert.equal((await call('/api/combat/ascension-accept',{characterId:id,requestId:randomUUID()})).status,200);const start=await call('/api/combat/start',{characterId:id,areaId:'class_advancement',enemyId:guardian.id,requestId:randomUUID()});assert.equal(start.status,201,JSON.stringify(start));assert.equal(start.value.encounter.bossPhase.rank,1);assert.equal((await call('/api/combat?characterId='+id)).value.encounter.id,start.value.encounter.id);
 const promoted=await call('/api/combat/ascension-complete',{characterId:readyId,requestId:randomUUID(),relicId:'ascension_mage',confirm:true});assert.equal(promoted.status,200,JSON.stringify(promoted));assert.equal(promoted.value.character.className,'Archmage');assert.equal((await call('/api/combat?characterId='+readyId)).value.character.advancedClassId,'archmage');assert.equal((await call('/api/characters')).value.characters.find(c=>c.id===readyId).className,'Archmage');
 for(const file of ['area-ascension-cave-premium.webp','mob-ascension_guardian-portrait.webp','mob-ascension_guardian-premium.webp','mob-ascension_guardian-portrait-v2.webp']){const res=await fetch(url+'/art/'+file);assert.equal(res.status,200);assert.match(res.headers.get('content-type'),/image\/webp/);assert.deepEqual(Buffer.from(await res.arrayBuffer()),readFileSync(join(dir,'public','art',file)));}
 for(const file of ['mob-ascension_guardian-placeholder.svg','area-ascension-cave-placeholder.svg']){const res=await fetch(url+'/art/'+file);assert.equal(res.status,200);assert.match(res.headers.get('content-type'),/image\/svg/);}
 }finally{if(child&&child.exitCode===null){const done=once(child,'exit');child.kill();await done;}rmSync(dir,{recursive:true,force:true});}
});

import {advancedClassFor} from '../src/ascension.mjs';
test('All six promotions consume the correct quest entitlement once and preserve character progression',async()=>{
 const db=openDatabase(':memory:');try{seed(db);const call=api(db),path='/api/combat/ascension-complete';
 for(const cls of ['assassin','warrior','mage','ranger','necromancer','paladin']){
  const id=hero(db,'a',50,cls);clear(db,id);const relic=ascensionRelic(cls),body={characterId:id,requestId:randomUUID(),relicId:relic.id,confirm:true};
  assert.equal((await call(path,body)).status,409);await call('/api/combat/ascension-accept',{characterId:id,requestId:randomUUID()});assert.equal((await call(path,body)).status,409);
  victory(db,id,guardian.id,'class_advancement');assert.equal((await quest(call,id)).advancementAvailable,true);
  assert.equal((await call(path,body,other)).status,404);assert.equal((await call(path,{...body,confirm:false})).status,400);assert.equal((await call(path,{...body,relicId:'ascension_fake'})).status,409);assert.equal((await api(db,false)(path,body)).status,409);
  victory(db,id,'ash_wolf',null,null,'active');assert.equal((await call(path,body)).status,409);db.prepare("UPDATE combat_encounters SET status='fled' WHERE character_id=? AND status='active'").run(id);
  const get=async()=>await(await call('/api/combat?characterId='+id)).json();const before=await get(),row=db.prepare('SELECT * FROM characters WHERE id=?').get(id);const res=await call(path,body);assert.equal(res.status,200,await res.clone().text());const result=await res.json(),after=await get(),target=advancedClassFor(cls);
  assert.equal(result.character.classId,cls);assert.equal(result.character.className,target.name);assert.equal(result.character.advancedClassId,target.id);assert.equal(after.character.stats.maxHealth,before.character.stats.maxHealth+120);assert.equal(after.character.stats.health,before.character.stats.health);assert.equal(after.character.stats.mana,before.character.stats.mana);
  for(const [stat,bonus] of Object.entries(target.bonuses))assert.equal(after.character.stats[stat],before.character.stats[stat]+bonus);
  assert.equal(after.character.stats.maxMana,before.character.stats.maxMana+(target.bonuses.intelligence??0)*(['mage','necromancer'].includes(cls)?3:2));
  assert.deepEqual(after.skills,before.skills);assert.deepEqual(after.equipment,before.equipment);assert.deepEqual(after.ability,before.ability);assert.deepEqual(db.prepare('SELECT * FROM characters WHERE id=?').get(id),row);
  assert.equal(result.milestone.advancement.name,target.name);assert.equal(result.milestone.advancement.level,row.level);assert.equal(result.milestone.advancement.bonuses.maxHealth,120);assert.equal(result.milestone.advancement.bonuses.maxMana,(target.bonuses.intelligence??0)*(['mage','necromancer'].includes(cls)?3:2));assert.equal(after.milestones.filter(e=>e.advancement).length,1);assert.deepEqual(after.milestones.find(e=>e.advancement),result.milestone);assert.equal(result.ascension.status,'advanced');assert.equal(result.ascension.relic,null);assert.equal(result.ascension.advancementAvailable,false);assert.equal(result.ascension.bossAvailable,false);assert.deepEqual(await(await call(path,body)).json(),result);assert.equal((await call(path,{...body,requestId:randomUUID()})).status,409);
  assert.equal((await quest(call,id)).advancement.id,target.id);
 }
 assert.equal(db.prepare('SELECT count(*) n FROM character_class_advancements').get().n,6);assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
 }finally{db.close();}
});
test('Schema 29 promotion migration preserves earned quest, victory, and old character rows; cascade and reopen',()=>{
 const dir=mkdtempSync(join(tmpdir(),'promotion-'));const p=join(dir,'save.sqlite');let db;try{db=new DatabaseSync(p);db.exec('PRAGMA foreign_keys=ON');for(const f of readdirSync(new URL('../migrations/',import.meta.url)).sort().filter(f=>/^0(0[1-9]|1[0-9]|2[0-9])_.*\.sql$/.test(f)))db.exec(readFileSync(new URL('../migrations/'+f,import.meta.url),'utf8'));seed(db);const id=hero(db,'a',50,'mage');clear(db,id);db.prepare('INSERT INTO character_ascension_quests(character_id,base_class_id) VALUES (?,?)').run(id,'mage');victory(db,id,guardian.id,'class_advancement');const snap=()=>['characters','character_ascension_quests','combat_encounters'].map(t=>db.prepare('SELECT * FROM '+t+' ORDER BY 1').all());const before=snap();db.close();db=openDatabase(p);assert.deepEqual(snap(),before);assert.equal(db.prepare('SELECT count(*) n FROM character_class_advancements').get().n,0);assert.equal(db.prepare('SELECT max(version) v FROM schema_migrations').get().v,46);db.prepare('INSERT INTO character_class_advancements(character_id) VALUES (?)').run(id);db.close();db=openDatabase(p);assert.equal(db.prepare('SELECT count(*) n FROM character_class_advancements').get().n,1);assert.equal(db.prepare("SELECT count(*) n FROM character_items WHERE character_id=? AND item_id='frontier_winter_sovereign_signet'").get(id).n,1);db.prepare('DELETE FROM character_items WHERE character_id=?').run(id);db.prepare('DELETE FROM combat_encounters WHERE character_id=?').run(id);db.prepare('DELETE FROM characters WHERE id=?').run(id);assert.equal(db.prepare('SELECT count(*) n FROM character_class_advancements').get().n,0);assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);}finally{try{db?.close();}catch{}rmSync(dir,{recursive:true,force:true});}
});

test('Glacier victory at level 50 unlocks optional Ascension before any Citadel victories; no existing progress changes',async()=>{
 const db=openDatabase(':memory:');try{seed(db);const id=hero(db,'a',50),call=api(db),accept=()=>call('/api/combat/ascension-accept',{characterId:id,requestId:randomUUID()});
 for(const n of routeNodes)victory(db,id,n.enemyId,null,n.id);
 for(const a of [...expandedAreas,frontierAreas[0]])for(const e of a.enemies)victory(db,id,e.id,a.id);
 const glacier=frontierAreas[1];for(const e of glacier.enemies.slice(0,-1))victory(db,id,e.id,glacier.id);
 assert.equal((await quest(call,id)).midpointMet,false);assert.equal((await accept()).status,409);
 victory(db,id,glacier.enemies.at(-1).id,glacier.id);
 db.prepare('UPDATE characters SET level=49 WHERE id=?').run(id);assert.equal((await quest(call,id)).canAccept,false);assert.equal((await accept()).status,409);
 db.prepare('UPDATE characters SET level=50 WHERE id=?').run(id);
 const snapshot=async()=> (await (await call('/api/combat?characterId='+id)).json()).expanded.beyond;
 const f=await snapshot();assert.equal(f.areas[2].status,'available');assert.equal(f.areas[2].completed,0);assert.equal(f.route.find(n=>n.id==='class_advancement').quest.canAccept,true);
 assert.equal((await accept()).status,200);
 const start=await call('/api/combat/start',{characterId:id,areaId:'class_advancement',enemyId:guardian.id,requestId:randomUUID()});assert.equal(start.status,201,await start.clone().text());assert.equal((await start.json()).encounter.enemy.maxHealth,guardian.health);
 assert.equal((await snapshot()).areas[2].completed,0);assert.equal(db.prepare('SELECT count(*) n FROM character_class_advancements').get().n,0);
 }finally{db.close();}
});

test('Scaled hunt tiers are server-owned, preview matches encounter, and level 100 stays in schema bounds',async()=>{
 const db=openDatabase(':memory:');try{seed(db);const id=hero(db,'a',62),call=api(db);clear(db,id);
 const snapshot=await (await call('/api/combat?characterId='+id)).json();const hunt=snapshot.hunts[0];assert.equal(hunt.status,'available');assert.deepEqual(hunt.tiers.map(t=>t.level),[57,62,67]);assert.ok(hunt.tiers[2].goldReward>hunt.tiers[1].goldReward&&hunt.tiers[1].xpReward>hunt.tiers[0].xpReward);
 const start={characterId:id,huntId:hunt.id,requestId:randomUUID()};assert.equal((await call('/api/combat/start',{...start,huntDifficulty:'invalid'})).status,400);
 const response=await call('/api/combat/start',{...start,huntDifficulty:'elite'});assert.equal(response.status,201,await response.clone().text());const row=db.prepare('SELECT * FROM combat_encounters WHERE character_id=? AND status=\'active\'').get(id);assert.equal(row.enemy_level,67);assert.equal(row.enemy_max_health,hunt.tiers[2].maxHealth);assert.equal(row.xp_reward,hunt.tiers[2].xpReward);assert.equal(row.gold_reward,hunt.tiers[2].goldReward);assert.equal(row.hunt_id,hunt.id);assert.equal(row.area_id,null);
 db.prepare("UPDATE combat_encounters SET status='fled' WHERE id=?").run(row.id);db.prepare('UPDATE characters SET level=100 WHERE id=?').run(id);const end=await call('/api/combat/start',{...start,requestId:randomUUID(),huntDifficulty:'elite'});assert.equal(end.status,201,await end.clone().text());assert.equal(db.prepare("SELECT enemy_level FROM combat_encounters WHERE character_id=? AND status='active'").get(id).enemy_level,100);
 }finally{db.close();}
});

test('Historical promotion appears once without guessing its level or changing saved attributes',async()=>{
 const db=openDatabase(':memory:');try{seed(db);const id=hero(db,'a',65,'assassin');db.prepare('INSERT INTO character_ascension_quests(character_id,base_class_id) VALUES (?,?)').run(id,'assassin');db.prepare('INSERT INTO character_class_advancements(character_id,advanced_at) VALUES (?,?)').run(id,'2026-12-07 16:30:00');const before=db.prepare('SELECT * FROM characters WHERE id=?').get(id);const call=api(db);for(let i=0;i<2;i++){const snap=await(await call('/api/combat?characterId='+id)).json();const found=snap.milestones.filter(e=>e.advancement);assert.equal(found.length,1);assert.equal(found[0].advancement.level,null);assert.equal(found[0].at,'2026-12-07T16:30:00.000Z');assert.deepEqual(found[0].advancement.bonuses,{dexterity:20,strength:8,vitality:12,maxHealth:120,maxMana:0});}assert.deepEqual(db.prepare('SELECT * FROM characters WHERE id=?').get(id),before);assert.equal(db.prepare('SELECT count(*) n FROM character_milestones').get().n,0);}finally{db.close();}
});
