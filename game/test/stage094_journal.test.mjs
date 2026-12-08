import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID,createHash} from 'node:crypto';
import {mkdtempSync,rmSync,cpSync,readFileSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createServer} from 'node:net';
import {setTimeout as delay} from 'node:timers/promises';
import {DatabaseSync} from 'node:sqlite';
import {openDatabase} from '../src/db.mjs';
import {createCombat} from '../src/combat.mjs';
import {createCharacters,savedCharacterView} from '../src/characters.mjs';
import {runInNewContext} from 'node:vm';
import {handle} from '../src/app.mjs';
import {towerFloors} from '../src/tower.mjs';
import {journalSnapshot} from '../src/journal.mjs';
const seed=(db,id,account,name,level=1)=>db.prepare("INSERT INTO characters(id,account_id,name,class_id,level,health,mana,gold) VALUES (?,?,?,'warrior',?,140,44,100)").run(id,account,name,level);
const victory=(db,id,enemy,date,status='victory')=>db.prepare(`INSERT INTO combat_encounters(id,character_id,enemy_id,enemy_name,enemy_level,enemy_health,enemy_max_health,enemy_attack,enemy_defense,enemy_evasion,xp_reward,gold_reward,status,completed_at,start_request_id) VALUES (?,?,?, ?,1,0,44,8,1,0,34,11,?,?,?)`).run(randomUUID(),id,enemy,enemy,status,date,randomUUID());
const authSeed=(db,account,token)=>{db.prepare('INSERT INTO accounts(id) VALUES (?)').run(account);db.prepare('INSERT INTO credentials(account_id,username,salt,password_hash) VALUES (?,?,?,?)').run(account,account+'user','0'.repeat(32),'0'.repeat(128));db.prepare('INSERT INTO sessions(token_hash,account_id,expires_at) VALUES (?,?,?)').run(createHash('sha256').update(token).digest('hex'),account,9999999999999);};
test('Daily progress is UTC-scoped and distinct; server-owned claims are atomic, single-use, scoped to each hero and reject stale days; title unlocks use existing history',async()=>{
 const db=openDatabase(':memory:');const a='a'.repeat(64),b='b'.repeat(64),hero=randomUUID(),sibling=randomUUID(),other=randomUUID();let now=Date.parse('2026-12-04T23:59:00Z');const origin='http://127.0.0.1:8787';
 try{authSeed(db,'a',a);authSeed(db,'b',b);seed(db,hero,'a','VeteranHero',31);seed(db,sibling,'a','SiblingHero');seed(db,other,'b','OtherHero');const combat=createCombat(db,{clock:()=>now});
 const call=async(path,body,token=a)=>{const res=await handle(new Request(origin+path,{method:body?'POST':'GET',headers:{cookie:'ashen_session='+token,...(body?{origin,'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})}),{origin,combat,health:()=>true,assets:{}});return {status:res.status,data:await res.json()};};
 const get=async(id=hero)=> (await call('/api/combat?characterId='+id)).data;
 const body={characterId:hero,questId:'victories',day:'2026-12-04',requestId:randomUUID()};
 assert.equal((await call('/api/combat/quest-claim',body)).status,409);
 for(const e of ['ash_wolf','ash_wolf','ash_wolf','mire_slime','hollow_bandit'])victory(db,hero,e,'2026-12-04 01:00:00');
 victory(db,hero,'grave_warden','2026-12-04 01:00:00','defeat');victory(db,hero,'thorn_stalker','2026-12-03 23:59:59');
 let j=(await get()).journal;assert.deepEqual(j.quests.map(q=>q.progress),[5,3,0,0,0]);assert.equal(j.achievements.find(x=>x.id==='level_30').unlocked,true);assert.equal(j.achievements.find(x=>x.id==='first_blood').unlocked,true);
 assert.equal((await call('/api/combat/quest-claim',body,b)).status,404);assert.equal((await call('/api/combat/quest-claim',{...body,characterId:sibling,requestId:randomUUID()})).status,409);
 const success=await call('/api/combat/quest-claim',body);assert.equal(success.status,200);assert.equal(success.data.character.gold,135);assert.deepEqual(await call('/api/combat/quest-claim',body),success);assert.equal((await call('/api/combat/quest-claim',{...body,requestId:randomUUID()})).status,409);
 assert.equal((await call('/api/combat/quest-claim',{...body,questId:'variety',requestId:randomUUID()})).data.character.gold,185);
 const select={characterId:hero,titleId:'level_30',requestId:randomUUID()};assert.equal((await call('/api/combat/title-select',{...select,titleId:'tower_25'})).status,409);assert.equal((await call('/api/combat/title-select',select)).data.journal.equippedTitle,'Ashen Champion');assert.equal((await get(sibling)).journal.equippedTitle,null);
 now+=120000;j=(await get()).journal;assert.equal(j.day,'2026-12-05');assert.deepEqual(j.quests.map(q=>[q.progress,q.claimed]),[[0,false],[0,false],[0,false],[0,false],[0,false]]);assert.equal(j.equippedTitle,'Ashen Champion');assert.equal((await call('/api/combat/quest-claim',{...body,requestId:randomUUID()})).data.error,'quest_day_changed');
 assert.equal((await call('/api/combat/title-select',{...select,titleId:null,requestId:randomUUID()})).data.journal.equippedTitle,null);assert.equal((await get()).character.gold,185);assert.equal((await get(sibling)).character.gold,100);
 }finally{db.close();}
});
test('Actual server accepts journal routes, preserves titles across reload, and cascades journal rows on confirmed deletion',{timeout:20000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ashen-journal-http-'));let child,db;
 try{for(const part of ['src','public','migrations'])cpSync(new URL('../'+part,import.meta.url),join(dir,part),{recursive:true});const sock=createServer();sock.listen(0,'127.0.0.1');await once(sock,'listening');const port=sock.address().port;await new Promise(r=>sock.close(r));const origin=`http://127.0.0.1:${port}`;child=spawn(process.execPath,[join(dir,'src','server.mjs')],{env:{...process.env,ASHEN_LOCAL_PORT:String(port)},stdio:['ignore','pipe','pipe']});let out='';child.stdout.on('data',x=>out+=x);child.stderr.on('data',x=>out+=x);let ready=false;for(let i=0;i<100;i++){try{ready=(await fetch(origin+'/api/health')).ok;}catch{}if(ready||child.exitCode!==null)break;await delay(80);}assert.ok(ready,out);
 for(const id of ['regional','hunts','tower']){const asset=await fetch(origin+`/art/quest-${id}.svg`);assert.equal(asset.status,200);assert.match(asset.headers.get('content-type'),/image\/svg\+xml/);assert.match(await asset.text(),/<svg/);}
 for(const id of ['first_blood','veteran','explorer','level_10','level_30','tower_10','tower_25','tower_30','tower_35','tower_40','tower_45','tower_50','level_50']){const asset=await fetch(origin+`/art/honor-${id}.svg`);assert.equal(asset.status,200);assert.match(asset.headers.get('content-type'),/image\/svg\+xml/);assert.match(await asset.text(),/<svg/);}
 for(const file of ['companion-ember_fox','companion-moonveil_moth','companion-mossback_tortoise','relic-ashglass_shard','relic-warden_seal','relic-spire_heart']){
  const url=`/art/${file}.webp`;
  const asset=await fetch(origin+url);
  assert.equal(asset.status,200);
  assert.equal(asset.headers.get('content-type'),'image/webp');
  assert.deepEqual(Buffer.from(await asset.arrayBuffer()),readFileSync(new URL('../public'+url,import.meta.url)));
 }
 let cookie='';const call=async(path,body)=>{const res=await fetch(origin+path,{method:body?'POST':'GET',headers:{...(cookie?{cookie}:{}),...(body?{origin,'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});if(res.headers.has('set-cookie'))cookie=res.headers.get('set-cookie').split(';')[0];return {status:res.status,data:await res.json()};};
 const creds={username:'journal_tester',password:'TestPassword123456'};assert.equal((await call('/api/auth/register',creds)).status,201);assert.equal((await call('/api/auth/login',creds)).status,200);
 const hero=(await call('/api/characters',{name:'JournalHero',classId:'warrior'})).data.character;const sibling=(await call('/api/characters',{name:'JournalSibling',classId:'mage'})).data.character;db=new DatabaseSync(join(dir,'data','ashen-local.sqlite'));db.exec('PRAGMA foreign_keys=ON');const day=new Date().toISOString().slice(0,10);
 // Seed saved completed history only in isolated test DB; HTTP actions tested below.
 for(const e of ['ash_wolf','ash_wolf','ash_wolf','mire_slime','hollow_bandit'])victory(db,hero.id,e,day+' 00:00:00');
 const claim=await call('/api/combat/quest-claim',{characterId:hero.id,questId:'victories',day,requestId:randomUUID()});assert.equal(claim.status,200);assert.equal(claim.data.character.gold,35);
 assert.equal((await call('/api/combat/title-select',{characterId:hero.id,titleId:'first_blood',requestId:randomUUID()})).status,200);assert.equal((await call('/api/combat?characterId='+hero.id)).data.journal.equippedTitle,'Ashborn');const heroState=(await call('/api/combat?characterId='+hero.id)).data.character;assert.equal(heroState.stats.weaponPower,1);assert.deepEqual(heroState.titleBonuses,{weaponPower:1});assert.equal(heroState.displayName,'JournalHero · Ashborn');const roster=(await call('/api/characters')).data.characters;assert.equal(roster.find(c=>c.id===hero.id).displayName,heroState.displayName);assert.equal(roster.find(c=>c.id===sibling.id).equippedTitle,null);
 for(let i=0;i<20;i++)victory(db,hero.id,'ash_wolf',day+' 01:00:00');
 const equipRelic=await call('/api/combat/relic-select',{characterId:hero.id,relicId:'ashglass_shard',requestId:randomUUID()});
 assert.equal(equipRelic.status,200);
 assert.equal(equipRelic.data.character.stats.weaponPower,3);
 const bring=await call('/api/combat/companion-select',{characterId:hero.id,companionId:'ember_fox',requestId:randomUUID()});
 assert.equal(bring.status,200);
 assert.equal(bring.data.journal.equippedCompanionId,'ember_fox');
 const reloaded=(await call('/api/combat?characterId='+hero.id)).data.journal;
 assert.equal(reloaded.equippedRelicId,'ashglass_shard');
 assert.equal(reloaded.equippedCompanionId,'ember_fox');
 assert.equal((await call('/api/combat/companion-select',{characterId:hero.id,companionId:null,requestId:randomUUID()})).data.journal.equippedCompanionId,null);
 assert.equal((await call('/api/combat?characterId='+sibling.id)).data.character.gold,0);assert.equal((await call('/api/characters/delete',{characterId:hero.id,confirmName:hero.name,confirmDelete:true})).status,200);for(const table of ['daily_quest_claims','character_titles','character_relics','character_companions'])assert.equal(db.prepare(`SELECT count(*) n FROM ${table}`).get().n,0);assert.ok(db.prepare('SELECT id FROM characters WHERE id=?').get(sibling.id));assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
 }finally{db?.close();if(child&&child.exitCode===null){const done=once(child,'exit');child.kill();await done;}rmSync(dir,{recursive:true,force:true});}
});
test('Schema 15 migration preserves prior hero history and supplies retroactive achievements',()=>{const dir=mkdtempSync(join(tmpdir(),'ashen-journal-migrate-'));const path=join(dir,'save.sqlite');let db;try{db=new DatabaseSync(path);db.exec('PRAGMA foreign_keys=ON');for(const f of readdirSync(new URL('../migrations/',import.meta.url)).filter(x=>/^0(?:0[1-9]|1[0-5])_/.test(x)).sort())db.exec(readFileSync(new URL('../migrations/'+f,import.meta.url),'utf8'));db.exec("INSERT INTO accounts(id) VALUES ('a')");const id=randomUUID();seed(db,id,'a','OldHero',31);victory(db,id,'ash_wolf','2026-12-01 00:00:00');const before=db.prepare('SELECT * FROM characters').all(),history=db.prepare('SELECT * FROM combat_encounters').all();db.close();db=openDatabase(path);assert.deepEqual(db.prepare('SELECT * FROM characters').all(),before);assert.deepEqual(db.prepare('SELECT * FROM combat_encounters').all(),history);assert.equal(journalSnapshot(db,before[0]).achievements.find(a=>a.id==='first_blood').unlocked,true);assert.equal(db.prepare('SELECT max(version) v FROM schema_migrations').get().v,46);assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);}finally{try{db.close()}catch{}rmSync(dir,{recursive:true,force:true});}});
test('Actual combat victory advances the journal without a client progress report',async()=>{const db=openDatabase(':memory:');try{const token='a'.repeat(64),id=randomUUID(),origin='http://127.0.0.1:8787';authSeed(db,'a',token);seed(db,id,'a','BattleHero',31);const combat=createCombat(db,{rng:()=>0.5});const call=async(path,body)=>{const res=await handle(new Request(origin+path,{method:body?'POST':'GET',headers:{cookie:'ashen_session='+token,...(body?{origin,'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})}),{origin,combat,health:()=>true,assets:{}});return {status:res.status,data:await res.json()};};const start=await call('/api/combat/start',{characterId:id,enemyId:'ash_wolf',requestId:randomUUID()});assert.equal(start.status,201);const won=await call('/api/combat/action',{characterId:id,encounterId:start.data.encounter.id,expectedTurn:0,action:'attack',requestId:randomUUID()});assert.equal(won.data.encounter.status,'victory');const journal=(await call('/api/combat?characterId='+id)).data.journal;assert.deepEqual(journal.quests.map(q=>q.progress),[1,1,0,0,0]);assert.equal(journal.achievements.find(a=>a.id==='first_blood').unlocked,true);}finally{db.close();}});

 test('Title effects are server-verified, additive to gear, non-stacking, and actually affect combat damage',async()=>{
 const db=openDatabase(':memory:');try{
 const token='a'.repeat(64),id=randomUUID(),other=randomUUID(),origin='http://127.0.0.1:8787';authSeed(db,'a',token);seed(db,id,'a','TitleHero');seed(db,other,'a','PlainHero');
 const combat=createCombat(db,{rng:()=>0.5}),characters=createCharacters(db);
 const call=async(path,body)=>{const res=await handle(new Request(origin+path,{method:body?'POST':'GET',headers:{cookie:'ashen_session='+token,...(body?{origin,'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})}),{origin,combat,characters,health:()=>true,assets:{}});return {status:res.status,data:await res.json()};};
 const choose=titleId=>call('/api/combat/title-select',{characterId:id,titleId,requestId:randomUUID()});
 assert.equal((await choose('first_blood')).status,409);
 victory(db,id,'ash_wolf','2026-12-01 00:00:00');
 for(const hero of [id,other]){const item=randomUUID();db.prepare("INSERT INTO character_items(id,character_id,item_id,item_name,slot,rarity,source,bonuses_json) VALUES (?,?,'test_sword','Test Sword','weapon','common','quest',?)").run(item,hero,JSON.stringify({weaponPower:3}));db.prepare("INSERT INTO character_equipment(character_id,slot,item_instance_id) VALUES (?,'weapon',?)").run(hero,item);}
 const selected=await choose('first_blood');assert.equal(selected.status,200);assert.equal(selected.data.character.stats.weaponPower,4);assert.equal(selected.data.character.equipmentBonuses.weaponPower,3);assert.deepEqual(selected.data.character.titleBonuses,{weaponPower:1});
 const damage=[];for(const hero of [id,other]){const start=await call('/api/combat/start',{characterId:hero,enemyId:'ash_wolf',requestId:randomUUID()});assert.equal(start.status,201);const attack=await call('/api/combat/action',{characterId:hero,encounterId:start.data.encounter.id,expectedTurn:0,action:'attack',requestId:randomUUID()});assert.equal(attack.status,200);damage.push(44-attack.data.encounter.enemy.health);}
 assert.equal(damage[0],damage[1]+1);assert.equal((await choose(null)).data.error,'encounter_active');
 db.prepare("UPDATE combat_encounters SET status='fled' WHERE character_id=? AND status='active'").run(id);
 db.prepare('UPDATE characters SET level=30 WHERE id=?').run(id);
 const rowBefore=db.prepare('SELECT * FROM characters WHERE id=?').get(id),before=savedCharacterView(db,rowBefore);
 const next=await choose('level_30');assert.equal(next.status,200);assert.deepEqual(next.data.character.titleBonuses,{weaponPower:2,defense:1});assert.equal(next.data.character.stats.weaponPower,5);assert.equal(next.data.character.stats.defense,1);assert.equal(next.data.character.displayName,'TitleHero · Ashen Champion');assert.equal(next.data.character.stats.maxHealth,before.stats.maxHealth);assert.equal(next.data.character.stats.maxMana,before.stats.maxMana);
 assert.deepEqual(db.prepare('SELECT * FROM characters WHERE id=?').get(id),rowBefore);
 assert.equal((await choose('level_30')).data.character.stats.weaponPower,5);
 const removed=await choose(null);assert.equal(removed.data.character.stats.weaponPower,3);assert.equal(removed.data.character.stats.defense,undefined);assert.equal(removed.data.character.displayName,'TitleHero');assert.deepEqual(removed.data.character.titleBonuses,{});
 db.prepare("INSERT INTO character_titles(character_id,title_id) VALUES (?,'tower_25')").run(id);assert.equal(savedCharacterView(db,rowBefore).equippedTitle,null);
 assert.equal(savedCharacterView(db,db.prepare('SELECT * FROM characters WHERE id=?').get(other)).stats.weaponPower,3);
 }finally{db.close();}
 });
 test('Hall of Honors previews one title at a time, shows locked progress and equips or removes only earned titles',()=>{
 const source=readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 function el(tag,text,cls){return {tag,text,cls,children:[],dataset:{},attrs:{},append(...x){this.children.push(...x)},replaceChildren(...x){this.children=x},setAttribute(k,v){this.attrs[k]=v},removeAttribute(k){delete this.attrs[k]},showModal(){this.open=true},close(){this.open=false}};}
 const calls=[];const context={node:el,meter:(...args)=>el('meter',args.join(' ')),makeButton:(text,handler,cls)=>({...el('button',text,cls),handler}),postCombat:(path,body)=>calls.push({path,body}),requestId:()=> 'req',loadCombatPanel(){}};
 const render=runInNewContext(source.slice(source.indexOf('// Stage 09.5d.5 — per-hero'),source.indexOf('function equipmentBonusText('))+source.slice(source.indexOf('function titleBonusText('),source.indexOf('function renderAdventureTabs('))+'\nrenderJournalSection',context);
 const data={character:{id:'hero'},journal:{day:'2026-12-04',quests:[],equippedTitleId:'first_blood',achievements:[{id:'first_blood',name:'First Blood',title:'Ashborn',unlocked:true,description:'Win first battle.',bonuses:{weaponPower:1}},{id:'level_10',name:'Growing Power',title:'Flamekeeper',unlocked:true,description:'Reach level 10.',bonuses:{strength:1,dexterity:1}},{id:'level_30',name:'Forged in Ash',title:'Ashen Champion',unlocked:false,description:'Reach level 30.',bonuses:{weaponPower:2,defense:1},progress:10,target:30}]}};
 const flat=e=>[e,...e.children.flatMap(flat)],root=render({},data,'titles'),grid=flat(root).find(x=>x.cls==='honor-gallery'),detail=flat(root).find(x=>x.tag==='dialog'),filters=flat(root).find(x=>x.cls==='honor-filters');
 const action=()=>flat(detail).find(x=>x.cls==='secondary-button honor-action');const pick=id=>grid.children.find(x=>x.attrs['aria-label'].startsWith(id)).handler();
 assert.equal(grid.children.length,3);assert.ok(!detail.open);assert.ok(!flat(root).some(x=>x.tag==='select'||x.cls==='title-preview'));
 filters.children[1].handler();assert.equal(grid.children.length,2);filters.children[2].handler();assert.equal(grid.children.length,1);pick('Ashen Champion');assert.equal(detail.open,true);assert.equal(action().disabled,true);assert.ok(flat(detail).some(x=>x.tag==='meter'&&x.text.includes('10 30')));assert.equal(calls.length,0);
 flat(detail).find(x=>x.attrs['aria-label']==='Close title details').handler();assert.equal(detail.open,false);filters.children[0].handler();pick('Flamekeeper');assert.equal(action().text,'Equip title');assert.equal(action().disabled,false);assert.ok(flat(detail).some(x=>x.text==='+1 Strength · +1 Dexterity'));action().handler();assert.equal(calls[0].body.titleId,'level_10');assert.equal(detail.open,false);
 pick('Ashborn');assert.equal(action().text,'Remove title');action().handler();assert.equal(calls[1].body.titleId,null);assert.equal(flat(detail).filter(x=>x.tag==='h4').length,1);
 });

test('Relics unlock from existing history, persist one selection, and apply real combat bonuses',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ashen-relics-')),path=join(dir,'save.sqlite');
 let db=openDatabase(path),combat;
 const hero=randomUUID(),other=randomUUID(),a='a'.repeat(64),b='b'.repeat(64);
 const origin='http://127.0.0.1:8787';
 try{
  authSeed(db,'a',a);authSeed(db,'b',b);seed(db,hero,'a','RelicHero',30);seed(db,other,'b','OtherHero');
  const getHero=()=>db.prepare('SELECT * FROM characters WHERE id=?').get(hero);
  const view=()=>savedCharacterView(db,getHero());
  combat=createCombat(db,{rng:()=>0});
  const call=async(path,body,token=a)=>{
   const res=await handle(new Request(origin+path,{method:'POST',headers:{origin,cookie:'ashen_session='+token,'content-type':'application/json'},body:JSON.stringify(body)}),{origin,combat,health:()=>true,assets:{}});
   return {status:res.status,data:await res.json()};
  };
  const select=(relicId,requestId=randomUUID(),token=a)=>call('/api/combat/relic-select',{characterId:hero,relicId,requestId},token);
  assert.equal((await select('ashglass_shard')).data.error,'relic_locked');
  assert.equal((await select('ashglass_shard',randomUUID(),b)).status,404);
  for(let i=0;i<24;i++)victory(db,hero,'ash_wolf','2026-11-20 01:00:00');
  victory(db,hero,'mire_slime','2026-11-20 02:00:00','defeat');
  assert.equal(journalSnapshot(db,getHero()).relics[0].progress,24);
  victory(db,hero,'ash_wolf','2026-11-20 03:00:00');
  const towerVictory=db.prepare(`INSERT INTO combat_encounters
   (id,character_id,enemy_id,enemy_name,enemy_level,enemy_health,enemy_max_health,enemy_attack,enemy_defense,enemy_evasion,xp_reward,gold_reward,status,completed_at,start_request_id,tower_floor)
   VALUES (?,?,?,?,1,0,44,8,1,0,34,11,'victory','2026-11-20 04:00:00',?,?)`);
  for(const floor of towerFloors.slice(0,11))towerVictory.run(randomUUID(),hero,floor.id,floor.name,randomUUID(),floor.floor);
  assert.equal(journalSnapshot(db,getHero()).relics[2].unlocked,false);
  const final=towerFloors.find(f=>f.floor===25);
  towerVictory.run(randomUUID(),hero,final.id,final.name,randomUUID(),final.floor);
  assert.equal(journalSnapshot(db,getHero()).relics[2].unlocked,true);
  const base=view();
  const id=randomUUID();
  const equip=await select('ashglass_shard',id);
  assert.equal(equip.status,200);
  assert.deepEqual(await select('ashglass_shard',id),equip);
  assert.equal(equip.data.character.stats.weaponPower,(base.stats.weaponPower??0)+2);
  assert.equal((await select('warden_seal')).data.character.stats.defense,(base.stats.defense??0)+2);
  assert.equal(view().stats.weaponPower??0,base.stats.weaponPower??0);
  assert.equal(db.prepare('SELECT count(*) AS n FROM character_relics').get().n,1);
  db.close();db=openDatabase(path);combat=createCombat(db,{rng:()=>0});
  assert.equal(view().equippedRelicId,'warden_seal');
  const started=await call('/api/combat/start',{characterId:hero,enemyId:'ash_wolf',requestId:randomUUID()});
  assert.equal(started.status,201);
  assert.equal(started.data.character.stats.defense,(base.stats.defense??0)+2);
  assert.equal((await select(null)).data.error,'encounter_active');
  db.prepare('DELETE FROM combat_encounters WHERE id=?').run(started.data.encounter.id);
  assert.equal((await select(null)).data.journal.equippedRelicId,null);
  assert.equal(view().stats.defense??0,base.stats.defense??0);
  assert.equal(view().stats.maxHealth,base.stats.maxHealth);
  assert.equal(view().gold,base.gold);
 }finally{db.close();rmSync(dir,{recursive:true,force:true});}
});

test('Schema 21 saves gain an empty relic slot without changing prior hero and encounter records',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ashen-relic-migration-')),path=join(dir,'save.sqlite');
 let db;
 try{
  db=new DatabaseSync(path);
  db.exec('PRAGMA foreign_keys=ON');
  const migrations=new URL('../migrations/',import.meta.url);
  for(const file of readdirSync(migrations).filter(name=>/^\d{3}_.*\.sql$/.test(name)&&Number(name.slice(0,3))<=21).sort())db.exec(readFileSync(new URL(file,migrations),'utf8'));
  db.exec("INSERT INTO accounts(id) VALUES ('a')");
  const hero=randomUUID();
  seed(db,hero,'a','LegacyRelicHero',34);
  for(let i=0;i<25;i++)victory(db,hero,'ash_wolf','2026-12-03 01:00:00');
  const tables=db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name!='schema_migrations' ORDER BY name").all().map(row=>row.name);
  const snapshot=()=>tables.map(name=>db.prepare(`SELECT * FROM ${name}`).all());
  const before=snapshot();
  db.close();db=openDatabase(path);
  assert.deepEqual(snapshot(),before);
  assert.equal(db.prepare('SELECT max(version) v FROM schema_migrations').get().v,46);
  const journal=journalSnapshot(db,{id:hero,level:34});
  assert.equal(journal.relics[0].unlocked,true);
  assert.equal(journal.equippedRelicId,null);
  db.prepare('INSERT INTO character_relics VALUES (?,?)').run(hero,'ashglass_shard');
  db.prepare('DELETE FROM combat_encounters WHERE character_id=?').run(hero);
  db.prepare('DELETE FROM characters WHERE id=?').run(hero);
  assert.equal(db.prepare('SELECT count(*) n FROM character_relics').get().n,0);
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
 }finally{db?.close();rmSync(dir,{recursive:true,force:true});}
});

test('Companions are earned retroactively, persist a single selection and apply perks once per victory',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ashen-companions-')),path=join(dir,'save.sqlite');
 let db=openDatabase(path),combat;
 const hero=randomUUID(),a='a'.repeat(64),b='b'.repeat(64),origin='http://127.0.0.1:8787';
 try{
  authSeed(db,'a',a);authSeed(db,'b',b);seed(db,hero,'a','CompanionHero',30);
  combat=createCombat(db,{rng:()=>0});
  const getHero=()=>db.prepare('SELECT * FROM characters WHERE id=?').get(hero);
  const call=async(path,body,token=a)=>{
   const res=await handle(new Request(origin+path,{method:'POST',headers:{origin,cookie:'ashen_session='+token,'content-type':'application/json'},body:JSON.stringify(body)}),{origin,combat,health:()=>true,assets:{}});
   return {status:res.status,data:await res.json()};
  };
  const select=(companionId,token=a)=>call('/api/combat/companion-select',{characterId:hero,companionId,requestId:randomUUID()},token);
  assert.equal((await select('ember_fox')).data.error,'companion_locked');
  assert.equal((await select('ember_fox',b)).status,404);
  for(let i=0;i<10;i++)victory(db,hero,'ash_wolf','2026-11-20 01:00:00');
  const towerVictory=db.prepare(`INSERT INTO combat_encounters
   (id,character_id,enemy_id,enemy_name,enemy_level,enemy_health,enemy_max_health,enemy_attack,enemy_defense,enemy_evasion,xp_reward,gold_reward,status,completed_at,start_request_id,tower_floor)
   VALUES (?,?,?,?,1,0,44,8,1,0,34,11,'victory','2026-11-20 04:00:00',?,?)`);
  for(const floor of towerFloors.slice(0,10))towerVictory.run(randomUUID(),hero,floor.id,floor.name,randomUUID(),floor.floor);
  assert.equal((await select('moonveil_moth')).data.journal.equippedCompanionId,'moonveil_moth');
  db.close();db=openDatabase(path);combat=createCombat(db,{rng:()=>0});
  assert.equal(journalSnapshot(db,getHero()).equippedCompanionId,'moonveil_moth');
  async function finishFight({hunt=false,towerReplay=false}={}){
   const started=await call('/api/combat/start',{characterId:hero,enemyId:'ash_wolf',requestId:randomUUID()});
   assert.equal(started.status,201);
   const encounterId=started.data.encounter.id;
   if(hunt)db.prepare("UPDATE combat_encounters SET enemy_id='briarhorn_stag',enemy_name='Briarhorn Stag',hunt_id='contract_briarhorn_stag',route_node=NULL WHERE id=?").run(encounterId);
   if(towerReplay)db.prepare("UPDATE combat_encounters SET enemy_id='tower_ashbound_acolyte',enemy_name='Ashbound Acolyte',route_node=NULL,tower_floor=1 WHERE id=?").run(encounterId);
   db.prepare('UPDATE combat_encounters SET enemy_health=1 WHERE id=?').run(encounterId);
   assert.equal((await select(null)).data.error,'encounter_active');
   const body={characterId:hero,encounterId,expectedTurn:0,action:'attack',requestId:randomUUID()};
   const result=await call('/api/combat/action',body);
   assert.equal(result.data.encounter.status,'victory');
   assert.deepEqual(await call('/api/combat/action',body),result);
   return result.data;
  }
  db.prepare('UPDATE characters SET mana=10 WHERE id=?').run(hero);
  db.prepare('INSERT INTO companion_bonds VALUES (?,?,?)').run(hero,'moonveil_moth',19);
  const rankUp=await finishFight();
  assert.equal(rankUp.character.stats.mana,12);
  assert.ok(rankUp.events.includes('Moonveil Moth reached Bond Rank II.'));
  const bond=()=>journalSnapshot(db,getHero()).companions.find(c=>c.id==='moonveil_moth').bond;
  assert.deepEqual(bond(),{rank:2,wins:20,next:60});
  const replay=await finishFight({towerReplay:true});
  assert.equal(replay.reward.xp,0);
  assert.equal(replay.character.stats.mana,15);
  assert.equal(bond().wins,20);
  assert.equal((await finishFight()).character.stats.mana,18);
  assert.equal(bond().wins,21);
  await select('mossback_tortoise');
  db.prepare('UPDATE characters SET health=10 WHERE id=?').run(hero);
  assert.equal((await finishFight()).character.stats.health,13);
  await select('ember_fox');
  assert.equal((await finishFight()).reward.gold,11);
  const before=getHero().gold;
  const hunt=await finishFight({hunt:true});
  assert.equal(hunt.reward.gold,13);
  assert.equal(getHero().gold,before+13);
  assert.equal(bond().wins,21);
  assert.equal(db.prepare('SELECT count(*) n FROM character_companions').get().n,1);
  assert.equal((await select(null)).data.journal.equippedCompanionId,null);
 }finally{db.close();rmSync(dir,{recursive:true,force:true});}
});

test('Schema 23 companion selections persist and begin at Bond I with no retroactive bond wins',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ashen-companion-bond-')),path=join(dir,'save.sqlite');
 let db;
 try{
  db=new DatabaseSync(path);
  db.exec('PRAGMA foreign_keys=ON');
  const migrations=new URL('../migrations/',import.meta.url);
  for(const file of readdirSync(migrations).filter(name=>/^\d{3}_.*\.sql$/.test(name)&&Number(name.slice(0,3))<=23).sort())db.exec(readFileSync(new URL(file,migrations),'utf8'));
  db.exec("INSERT INTO accounts(id) VALUES ('a')");
  const id=randomUUID();
  seed(db,id,'a','LegacyCompanionHero',34);
  for(let i=0;i<62;i++)victory(db,id,'ash_wolf','2026-12-03 01:00:00');
  db.prepare('INSERT INTO character_companions VALUES (?,?)').run(id,'ember_fox');
  db.close();db=openDatabase(path);
  const current=()=>journalSnapshot(db,{id,level:34});
  assert.equal(current().equippedCompanionId,'ember_fox');
  assert.deepEqual(current().companions[0].bond,{rank:1,wins:0,next:20});
  assert.equal(current().companions[0].bonuses.huntGold,2);
  assert.equal(db.prepare('SELECT count(*) n FROM combat_encounters').get().n,62);
  db.prepare('INSERT INTO companion_bonds VALUES (?,?,60)').run(id,'ember_fox');
  assert.deepEqual(current().companions[0].bond,{rank:3,wins:60,next:null});
  assert.equal(current().companions[0].bonuses.huntGold,4);
  assert.throws(()=>db.prepare('UPDATE companion_bonds SET wins=61').run());
  db.prepare('DELETE FROM combat_encounters WHERE character_id=?').run(id);
  db.prepare('DELETE FROM characters WHERE id=?').run(id);
  assert.equal(db.prepare('SELECT count(*) n FROM companion_bonds').get().n,0);
 }finally{db?.close();rmSync(dir,{recursive:true,force:true});}
});

test('Journal gallery shows artwork, locked progress, equipped status, and sends collection choices',()=>{
 const app=readFileSync(new URL('../public/app.js',import.meta.url),'utf8'),calls=[];
 const node=(tag,text,cls)=>({tag,text,cls,children:[],append(...children){this.children.push(...children);},setAttribute(){}});
 const code=app.slice(app.indexOf('function renderJournalCollection('),app.indexOf('function renderJournalSection('));
 const render=runInNewContext(code+'\nrenderJournalCollection',{
  node,image:(src,alt,cls)=>({...node('img',alt,cls),src}),
  makeButton:(text,action,cls)=>({...node('button',text,cls),action}),
  postCombat:(path,body)=>calls.push([path,body]),requestId:()=> 'receipt',romanRank:()=> 'II'
 });
 const data={character:{id:'hero'},journal:{equippedCompanionId:'ember_fox',companions:[
  {id:'ember_fox',name:'Ember Fox',perk:'3 extra Gold',unlocked:true,bond:{rank:2,wins:23,next:60}},
  {id:'moonveil_moth',name:'Moonveil Moth',perk:'2 Mana',unlocked:false,description:'Defeat 8 distinct enemies.',progress:2,target:8}
 ],relics:[{id:'ashglass_shard',name:'Ashglass Shard',bonuses:{weaponPower:2},unlocked:true}]}};
 const flatten=n=>[n,...n.children.flatMap(flatten)];
 const companions=flatten(render({},data,true));
 assert.ok(companions.some(n=>n.src==='/art/companion-ember_fox.webp'));
 assert.ok(companions.some(n=>n.text==='Traveling with you'));
 assert.ok(companions.some(n=>n.text==='2 / 8'));
 const bar=companions.find(n=>n.tag==='progress');
 assert.equal(bar.value,23);assert.equal(bar.max,60);
 assert.equal(companions.filter(n=>n.tag==='button').length,1);
 companions.find(n=>n.tag==='button').action();
 assert.equal(calls[0][0],'/api/combat/companion-select');
 assert.equal(calls[0][1].companionId,null);
 const relics=flatten(render({},data));
 assert.ok(relics.some(n=>n.src==='/art/relic-ashglass_shard.webp'));
 relics.find(n=>n.tag==='button').action();
 assert.equal(calls[1][0],'/api/combat/relic-select');
 assert.equal(calls[1][1].relicId,'ashglass_shard');
});
