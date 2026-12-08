import {classAbility,maximumMana} from '../src/progression.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDatabase } from '../src/db.mjs';
import { createAuth } from '../src/auth.mjs';
import { createCharacters } from '../src/characters.mjs';
import { createCombat } from '../src/combat.mjs';
import { createEquipment } from '../src/equipment.mjs';
import { expandedAreas } from '../src/expanded-areas.mjs';
import { handle } from '../src/app.mjs';

const origin='http://127.0.0.1:8787', now=1700000000000;
const hash=t=>createHash('sha256').update(t).digest('hex');
function seed(db,id,token,expiry=now+60000){
  db.prepare('INSERT INTO accounts(id) VALUES (?)').run(id);
  db.prepare('INSERT INTO credentials(account_id,username,salt,password_hash) VALUES (?,?,?,?)')
    .run(id,id+'user','0'.repeat(32),'0'.repeat(128));
  db.prepare('INSERT INTO sessions(token_hash,account_id,expires_at) VALUES (?,?,?)').run(hash(token),id,expiry);
}
async function fixture(fn,{rng=()=>0.5,expandedEnabled=false}={}){
  const db=openDatabase(':memory:'),a='a'.repeat(64),b='b'.repeat(64);
  seed(db,'alpha',a);seed(db,'bravo',b);
  let time=now;
  const clock=()=>time,auth=createAuth(db,{clock}),characters=createCharacters(db,{clock}),combat=createCombat(db,{clock,rng,expandedEnabled}),equipment=createEquipment(db,{clock});
  const call=(path,body,token=a,opts={})=>{
    const method=opts.method??(body===undefined?'GET':'POST');
    const headers={...(token?{cookie:'ashen_session='+token}:{}),...(body===undefined?{}:{origin,'content-type':'application/json'}),...opts.headers};
    return handle(new Request(origin+path,{method,headers,...(body===undefined?{}:{body:JSON.stringify(body)})}),
      {origin,auth,characters,combat,equipment,health:()=>true,assets:{}});
  };
  try{await fn({db,call,a,b,advance:ms=>time+=ms});}finally{db.close();}
}
async function makeCharacter(call,name='Hero',classId='assassin',token){
  const r=await call('/api/characters',{name,classId},token);
  assert.equal(r.status,201,await r.clone().text());
  return (await r.json()).character;
}
async function start(call,character,enemyId='ash_wolf',token){
  const body={characterId:character.id,enemyId,requestId:randomUUID()};
  const r=await call('/api/combat/start',body,token);
  assert.equal(r.status,201,await r.clone().text());
  return {body,result:await r.json()};
}
const action=(character,encounter,actionName='attack',extra={})=>({
  characterId:character.id,encounterId:encounter.id,expectedTurn:encounter.turn,
  action:actionName,requestId:randomUUID(),...extra
});

test('schema 4 migration preserves progression and initializes persistent health and mana',()=>{
  const dir=mkdtempSync(join(tmpdir(),'ashen-stage04-')),path=join(dir,'legacy.sqlite');
  try{
    let db=new DatabaseSync(path);
    for(const file of ['001_foundation.sql','002_auth.sql','003_characters.sql'])
      db.exec(readFileSync(new URL('../migrations/'+file,import.meta.url),'utf8'));
    db.exec("INSERT INTO accounts(id) VALUES ('old'); INSERT INTO characters(id,account_id,name,class_id,level,xp,gold) VALUES ('c','old','Veteran','assassin',3,42,77)");
    db.close();
    db=openDatabase(path);
    const row=db.prepare("SELECT * FROM characters WHERE id='c'").get();
    assert.equal(row.level,3);assert.equal(row.xp,42);assert.equal(row.gold,77);
    assert.equal(row.health,150);assert.equal(row.mana,76);
    assert.equal(db.prepare('SELECT max(version) AS v FROM schema_migrations').get().v,46);
    db.close();
  }finally{rmSync(dir,{recursive:true,force:true});}
});

test('authenticated combat overview returns owned character, five enemies and class ability',()=>fixture(async({call})=>{
  const c=await makeCharacter(call,'Scout','ranger');
  const r=await call('/api/combat?characterId='+c.id);
  assert.equal(r.status,200);const data=await r.json();
  assert.equal(data.character.id,c.id);assert.equal(data.character.stats.health,120);
  assert.equal(data.enemies.length,5);assert.equal(data.ability.id,'piercing_shot');
  assert.equal(data.encounter,null);
}));

test('combat overview and actions reject anonymous, foreign and unknown characters',()=>fixture(async({call,b})=>{
  const c=await makeCharacter(call,'Owned');
  assert.equal((await call('/api/combat?characterId='+c.id,undefined,null)).status,401);
  assert.equal((await call('/api/combat?characterId='+c.id,undefined,b)).status,404);
  assert.equal((await call('/api/combat?characterId=not-a-uuid')).status,400);
}));

test('starting an encounter is server-defined, persistent and limited to one active fight',()=>fixture(async({db,call})=>{
  const c=await makeCharacter(call);
  const {result}=await start(call,c);
  assert.equal(result.encounter.enemy.id,'ash_wolf');
  assert.equal(result.encounter.enemy.health,44);
  assert.equal(result.encounter.status,'active');
  assert.equal(db.prepare('SELECT count(*) AS n FROM combat_encounters').get().n,1);
  assert.equal((await call('/api/combat/start',{characterId:c.id,enemyId:'mire_slime',requestId:randomUUID()})).status,409);
  const overview=await (await call('/api/combat?characterId='+c.id)).json();
  assert.equal(overview.encounter.id,result.encounter.id);
}));

test('start request idempotency returns the same encounter and rejects changed payload',()=>fixture(async({call})=>{
  const c=await makeCharacter(call);
  const body={characterId:c.id,enemyId:'ash_wolf',requestId:randomUUID()};
  const first=await call('/api/combat/start',body),again=await call('/api/combat/start',body);
  assert.equal(first.status,201);assert.deepEqual(await again.json(),await first.json());
  const changed=await call('/api/combat/start',{...body,enemyId:'mire_slime'});
  assert.equal(changed.status,409);
}));


test('expired start receipt cannot be replayed as a new encounter',()=>fixture(async({db,call})=>{
  const c=await makeCharacter(call);
  const {body,result}=await start(call,c);
  db.prepare('DELETE FROM combat_request_receipts WHERE request_id=?').run(body.requestId);
  db.prepare("UPDATE combat_encounters SET status='fled',completed_at=CURRENT_TIMESTAMP WHERE id=?").run(result.encounter.id);
  const retry=await call('/api/combat/start',body);
  assert.equal(retry.status,409);
  assert.equal((await retry.json()).error,'request_expired');
}));

test('basic attack damages enemy, enemy retaliates and turn is persisted',()=>fixture(async({call})=>{
  const c=await makeCharacter(call);
  const {result:startResult}=await start(call,c);
  const req=action(c,startResult.encounter);
  const r=await call('/api/combat/action',req);
  assert.equal(r.status,200);const result=await r.json();
  assert.equal(result.encounter.turn,1);
  assert.equal(result.encounter.enemy.health,34);
  assert.equal(result.character.stats.health,100);
  assert.ok(result.events.some(x=>x.includes('strike for 10 damage')));
  assert.ok(result.events.some(x=>x.includes('Ash Wolf hits you for 10 damage')));
}));

test('action request idempotency prevents duplicate damage, turns and rewards',()=>fixture(async({db,call})=>{
  const c=await makeCharacter(call);
  const {result:startResult}=await start(call,c);
  const req=action(c,startResult.encounter);
  const first=await call('/api/combat/action',req),again=await call('/api/combat/action',req);
  assert.equal(first.status,200);assert.deepEqual(await again.json(),await first.json());
  assert.equal(db.prepare('SELECT turn FROM combat_encounters').get().turn,1);
  assert.equal(db.prepare('SELECT count(*) AS n FROM combat_request_receipts').get().n,2);
  assert.equal((await call('/api/combat/action',{...req,requestId:randomUUID()})).status,409);
}));

test('all six classes receive their own server-defined combat ability',()=>fixture(async({call,b})=>{
  const ids=['warrior','mage','ranger','assassin','necromancer','paladin'];
  const expected=['shieldbreaker','arcane_bolt','piercing_shot','shadow_strike','soul_drain','radiant_smite'];
  for(let i=0;i<ids.length;i++){
    const c=await makeCharacter(call,'Hero'+i,ids[i],i<3?undefined:b);
    const data=await (await call('/api/combat?characterId='+c.id,undefined,i<3?undefined:b)).json();
    assert.equal(data.ability.id,expected[i]);
  }
}));

test('class ability spends mana and returns class-specific combat feedback',()=>fixture(async({call})=>{
  const c=await makeCharacter(call,'Shadow','assassin');
  const {result:startResult}=await start(call,c);
  const req=action(c,startResult.encounter,'ability',{abilityId:'shadow_strike'});
  const r=await call('/api/combat/action',req);
  assert.equal(r.status,200);const result=await r.json();
  assert.equal(result.character.stats.mana,34);
  assert.ok(result.events.some(x=>x.includes('Shadow Strike')));
}));

test('invalid abilities and insufficient mana do not consume a turn or mana',()=>fixture(async({db,call})=>{
  const c=await makeCharacter(call,'Mage','mage');
  const {result:startResult}=await start(call,c);
  assert.equal((await call('/api/combat/action',action(c,startResult.encounter,'ability',{abilityId:'shadow_strike'}))).status,400);
  db.prepare('UPDATE characters SET mana=0 WHERE id=?').run(c.id);
  const r=await call('/api/combat/action',action(c,startResult.encounter,'ability',{abilityId:'arcane_bolt'}));
  assert.equal(r.status,409);assert.equal((await r.json()).error,'insufficient_mana');
  assert.equal(db.prepare('SELECT turn FROM combat_encounters').get().turn,0);
  assert.equal(db.prepare('SELECT mana FROM characters').get().mana,0);
}));

test('successful flee ends encounter without enemy retaliation',()=>fixture(async({call})=>{
  const c=await makeCharacter(call);
  const {result:startResult}=await start(call,c);
  const r=await call('/api/combat/action',action(c,startResult.encounter,'flee'));
  assert.equal(r.status,200);const result=await r.json();
  assert.equal(result.encounter.status,'fled');
  assert.equal(result.character.stats.health,110);
  assert.equal(result.encounter.enemy.health,44);
}));

test('victory grants server-side XP and gold and levels up with derived stat growth',()=>fixture(async({db,call})=>{
  const c=await makeCharacter(call);
  db.prepare('UPDATE characters SET xp=95,gold=2 WHERE id=?').run(c.id);
  const {result:startResult}=await start(call,c);
  db.prepare('UPDATE combat_encounters SET enemy_health=1 WHERE id=?').run(startResult.encounter.id);
  const r=await call('/api/combat/action',action(c,startResult.encounter));
  assert.equal(r.status,200);const result=await r.json();
  assert.equal(result.encounter.status,'victory');
  assert.equal(result.character.level,2);assert.equal(result.character.xp,29);
  assert.equal(result.character.gold,13);assert.equal(result.reward.xp,34);
  assert.equal(result.character.stats.maxHealth,130);
  assert.equal(result.character.stats.health,130);
  assert.equal(result.events.some(x=>x.includes('Level up!')),true);
  assert.equal(db.prepare('SELECT count(*) AS n FROM combat_request_receipts').get().n,2);
}));

test('defeat persists zero health and recovery restores a safe partial reserve',()=>fixture(async({db,call})=>{
  const c=await makeCharacter(call);
  db.prepare('UPDATE characters SET health=1 WHERE id=?').run(c.id);
  const {result:startResult}=await start(call,c);
  const r=await call('/api/combat/action',action(c,startResult.encounter));
  assert.equal(r.status,200);const result=await r.json();
  assert.equal(result.encounter.status,'defeat');assert.equal(result.character.stats.health,0);
  assert.equal((await call('/api/combat/start',{characterId:c.id,enemyId:'ash_wolf',requestId:randomUUID()})).status,409);
  const recovery=await call('/api/combat/recover',{characterId:c.id,requestId:randomUUID()});
  assert.equal(recovery.status,200);const recovered=await recovery.json();
  assert.equal(recovered.character.stats.health,55);assert.equal(recovered.character.stats.mana,22);
  assert.equal((await call('/api/combat/start',{characterId:c.id,enemyId:'ash_wolf',requestId:randomUUID()})).status,201);
}));

test('paid Ashen Camp recovery restores only a partial resource amount and charges server-calculated gold once',()=>fixture(async({db,call})=>{
  const c=await makeCharacter(call,'Restorer');
  db.prepare('UPDATE characters SET health=80,mana=20,gold=100 WHERE id=?').run(c.id);
  const overview=await (await call('/api/combat?characterId='+c.id)).json();
  assert.deepEqual(overview.restore.health,{amount:30,goldCost:20,canAfford:true});
  assert.deepEqual(overview.restore.mana,{amount:16,goldCost:23,canAfford:true});
  const body={characterId:c.id,resource:'health',requestId:randomUUID()};
  const first=await call('/api/combat/restore',body);
  assert.equal(first.status,200);const restored=await first.json();
  assert.equal(restored.goldSpent,20);
  assert.equal(restored.restored.amount,30);
  assert.equal(restored.character.stats.health,110);
  assert.equal(restored.character.stats.mana,20);
  assert.equal(restored.character.gold,80);
  const replay=await call('/api/combat/restore',body);
  assert.deepEqual(await replay.json(),restored);
  assert.equal(db.prepare('SELECT gold FROM characters WHERE id=?').get(c.id).gold,80);
}));

test('paid camp recovery rejects insufficient gold without changing resources or currency',()=>fixture(async({db,call})=>{
  const c=await makeCharacter(call,'BrokeRestorer');
  db.prepare('UPDATE characters SET health=80,mana=20,gold=5 WHERE id=?').run(c.id);
  const r=await call('/api/combat/restore',{characterId:c.id,resource:'health',requestId:randomUUID()});
  assert.equal(r.status,409);assert.deepEqual(await r.json(),{error:'insufficient_gold',requiredGold:20,currentGold:5});
  const row=db.prepare('SELECT health,mana,gold FROM characters WHERE id=?').get(c.id);
  assert.deepEqual(Object.fromEntries(Object.entries(row)),{health:80,mana:20,gold:5});
}));

test('paid camp recovery is blocked during an active encounter and when selected resource is already full',()=>fixture(async({db,call})=>{
  const c=await makeCharacter(call,'BattleRestorer');
  const {result}=await start(call,c);
  db.prepare('UPDATE characters SET health=80,mana=20,gold=100 WHERE id=?').run(c.id);
  const active=await call('/api/combat/restore',{characterId:c.id,resource:'health',requestId:randomUUID()});
  assert.equal(active.status,409);assert.equal((await active.json()).error,'encounter_active');
  assert.equal(db.prepare('SELECT gold FROM characters WHERE id=?').get(c.id).gold,100);
  db.prepare("UPDATE combat_encounters SET status='fled',completed_at=CURRENT_TIMESTAMP WHERE id=?").run(result.encounter.id);
  db.prepare('UPDATE characters SET health=110,mana=44 WHERE id=?').run(c.id);
  const full=await call('/api/combat/restore',{characterId:c.id,resource:'health',requestId:randomUUID()});
  assert.equal(full.status,409);assert.equal((await full.json()).error,'restore_not_needed');
}));

test('foreign origin, methods, forged inputs and body limits are rejected',()=>fixture(async({call,c})=>{
  const hero=await makeCharacter(call);
  assert.equal((await call('/api/combat/start',{characterId:hero.id,enemyId:'dragon',requestId:randomUUID()})).status,400);
  assert.equal((await call('/api/combat/start',{characterId:hero.id,enemyId:'ash_wolf',requestId:'bad'})).status,400);
  assert.equal((await call('/api/combat/start',{characterId:hero.id,enemyId:'ash_wolf',requestId:randomUUID(),gold:999})).status,400);
  assert.equal((await call('/api/combat?characterId='+hero.id,undefined,undefined,{method:'DELETE'})).status,405);
  assert.equal((await call('/api/combat/start',{characterId:hero.id,enemyId:'ash_wolf',requestId:randomUUID()},undefined,{headers:{origin:'https://evil.invalid'}})).status,403);
  assert.equal((await call('/api/combat/start',{characterId:hero.id,enemyId:'ash_wolf',requestId:randomUUID()},undefined,{headers:{'content-type':'text/plain'}})).status,415);
  const huge=await call('/api/combat/start',{characterId:hero.id,enemyId:'ash_wolf',requestId:randomUUID(),extra:'x'.repeat(3000)});
  assert.equal(huge.status,413);
}));

test('account cannot act on another account character or encounter',()=>fixture(async({call,b})=>{
  const alpha=await makeCharacter(call,'Alpha');
  const {result:startResult}=await start(call,alpha);
  const beta=await makeCharacter(call,'Bravo','warrior',b);
  assert.equal((await call('/api/combat?characterId='+alpha.id,undefined,b)).status,404);
  const forged=action(beta,startResult.encounter);
  assert.equal((await call('/api/combat/action',forged,b)).status,404);
}));

test('stale turn and reused request id with altered payload are rejected',()=>fixture(async({call})=>{
  const c=await makeCharacter(call);
  const {result:startResult}=await start(call,c);
  const first=action(c,startResult.encounter);
  assert.equal((await call('/api/combat/action',first)).status,200);
  assert.equal((await call('/api/combat/action',{...first,requestId:randomUUID()})).status,409);
  assert.equal((await call('/api/combat/action',{...first,action:'flee'})).status,409);
}));

// Stage 07: exercise actual authenticated actions, not simulated UI unlocks.
const storyStart=(call,c,n,token)=>call('/api/combat/start',{characterId:c.id,routeNode:n,requestId:randomUUID()},token);
const overview=async(call,c)=>(await (await call('/api/combat?characterId='+c.id)).json()).route;
async function winFight(call,c,e){
  for(let i=0;i<30&&e.status==='active';i++){
    const r=await call('/api/combat/action',action(c,e));assert.equal(r.status,200,await r.clone().text());e=(await r.json()).encounter;
  }
  assert.equal(e.status,'victory');return e;
}
test('Stage 07 route unlocks only through owned story victories; full route and replay',()=>fixture(async({db,call,b})=>{
  const c=await makeCharacter(call,'CampaignHero'),other=await makeCharacter(call,'OtherHero');
  db.prepare('UPDATE characters SET level=20,health=490,mana=300 WHERE id=?').run(c.id);
  assert.deepEqual((await overview(call,c)).nodes.map(n=>n.status),['available','locked','locked','locked','locked']);
  assert.equal((await storyStart(call,c,2)).status,409);
  assert.equal((await storyStart(call,c,1,b)).status,404);
  assert.equal((await storyStart(call,c,0)).status,400);
  assert.equal((await call('/api/combat/start',{characterId:c.id,routeNode:1,enemyId:'grave_warden',requestId:randomUUID()})).status,400);
  const hunt=(await start(call,c,'grave_warden')).result.encounter;
  assert.equal(hunt.routeNode,null);await winFight(call,c,hunt);
  assert.equal((await overview(call,c)).completed,0);
  for(let n=1;n<=5;n++){
    const r=await storyStart(call,c,n);assert.equal(r.status,201,await r.clone().text());const e=(await r.json()).encounter;
    assert.equal(e.routeNode,n);assert.equal((await overview(call,c)).nodes[n-1].status,'active');
    if(n<5)assert.equal((await storyStart(call,c,n+1)).status,409);
    await winFight(call,c,e);const view=await overview(call,c);assert.equal(view.completed,n);assert.equal(view.nextNode,n===5?null:n+1);
  }
  assert.ok((await overview(call,c)).nodes.every(n=>n.status==='cleared'));
  assert.equal((await overview(call,other)).completed,0);
  const r=await storyStart(call,c,1);assert.equal(r.status,201);await winFight(call,c,(await r.json()).encounter);
  assert.equal((await overview(call,c)).completed,5);
},{rng:()=>0}));
test('Stage 07 fleeing and defeat leave story progress locked; duplicate starts are idempotent',()=>fixture(async({call,db})=>{
  const c=await makeCharacter(call,'RouteEscape');
  const body={characterId:c.id,routeNode:1,requestId:randomUUID()};
  const a=await call('/api/combat/start',body),b=await call('/api/combat/start',body);assert.equal(a.status,201);assert.equal(b.status,201);
  const first=await a.json();assert.deepEqual(await b.json(),first);
  const f=await call('/api/combat/action',action(c,first.encounter,'flee'));assert.equal((await f.json()).encounter.status,'fled');
  assert.equal((await overview(call,c)).completed,0);assert.equal((await storyStart(call,c,2)).status,409);
  const r=await storyStart(call,c,1);const e=(await r.json()).encounter;
  db.prepare('UPDATE characters SET health=1 WHERE id=?').run(c.id);
  const d=await call('/api/combat/action',action(c,e));assert.equal((await d.json()).encounter.status,'defeat');
  assert.equal((await overview(call,c)).completed,0);
},{rng:()=>0}));
test('Stage 07 schema 4 upgrade preserves character, old victories, credentials and active fights',()=>{
  const dir=mkdtempSync(join(tmpdir(),'ashen-route-upgrade-')),path=join(dir,'legacy.sqlite');
  try{
    let db=new DatabaseSync(path);
    for(const f of ['001_foundation.sql','002_auth.sql','003_characters.sql','004_combat.sql'])db.exec(readFileSync(new URL('../migrations/'+f,import.meta.url),'utf8'));
    seed(db,'alpha','a'.repeat(64));
    db.exec("INSERT INTO characters(id,account_id,name,class_id,level,xp,gold,health,mana) VALUES ('old','alpha','Veteran','assassin',6,25,541,94,44)");
    const insert=db.prepare("INSERT INTO combat_encounters(id,start_request_id,character_id,enemy_id,enemy_name,enemy_level,enemy_health,enemy_max_health,enemy_attack,enemy_defense,enemy_evasion,xp_reward,gold_reward,status) VALUES (?,?,'old','ash_wolf','Ash Wolf',1,?,44,8,1,0.08,34,11,?)");
    insert.run('won','req1',0,'victory');insert.run('active','req2',44,'active');
    const before=db.prepare('SELECT * FROM characters').all(),enc=db.prepare('SELECT * FROM combat_encounters ORDER BY id').all(),credentials=db.prepare('SELECT * FROM credentials').all(),sessions=db.prepare('SELECT * FROM sessions').all();db.close();
    db=openDatabase(path);assert.deepEqual(db.prepare('SELECT * FROM characters').all(),before);
    assert.deepEqual(db.prepare('SELECT * FROM credentials').all(),credentials);assert.deepEqual(db.prepare('SELECT * FROM sessions').all(),sessions);
    assert.deepEqual(db.prepare('SELECT * FROM combat_encounters ORDER BY id').all().map(({route_node,area_id,tower_floor,hunt_id,...r})=>{assert.equal(route_node,null);assert.equal(area_id,null);assert.equal(tower_floor,null);assert.equal(hunt_id,null);return r;}),enc.map(r=>({...r})));
    assert.equal(db.prepare('SELECT max(version) AS v FROM schema_migrations').get().v,46);assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');db.close();
    db=openDatabase(path);assert.equal(db.prepare('SELECT count(*) AS n FROM schema_migrations').get().n,46);db.close();
  }finally{rmSync(dir,{recursive:true,force:true});}
});

const expandedOverview=async(call,c)=>(await (await call('/api/combat?characterId='+c.id)).json()).expanded;
const areaBody=(c,a,e)=>({characterId:c.id,areaId:a.id,enemyId:e.id,requestId:randomUUID()});
const areaStart=(call,c,a,e,token)=>call('/api/combat/start',areaBody(c,a,e),token);
async function completePrologue(call,db,c){
  db.prepare('UPDATE characters SET level=80,health=1690,mana=1308 WHERE id=?').run(c.id);
  for(let n=1;n<=5;n++){const r=await storyStart(call,c,n);assert.equal(r.status,201);await winFight(call,c,(await r.json()).encounter);}
}
test('Stage 07.2 catalog has 25 unique stronger enemies and one guardian per area',()=>{
  assert.equal(expandedAreas.length,5);const ids=new Set();let previous=3;
  for(const a of expandedAreas){assert.equal(a.enemies.length,5);assert.equal(a.enemies.filter(e=>e.role==='guardian').length,1);assert.equal(a.enemies.at(-1).role,'guardian');for(const e of a.enemies){assert.ok(!ids.has(e.id));ids.add(e.id);assert.ok(e.level>=previous&&e.level>3);previous=e.level;assert.ok(e.health>104&&e.attack>14);}}
  assert.equal(ids.size,25);
});
test('Stage 07.2 combat factory remains opt-in by default; local server enables the approved placeholder build',()=>fixture(async({call,db})=>{
 const c=await makeCharacter(call,'ArtGate');await completePrologue(call,db,c);const a=expandedAreas[0];const v=await expandedOverview(call,c);assert.equal(v.enabled,false);assert.equal(v.areas[0].status,'available');assert.equal(v.tower.discovered,true);assert.equal(v.tower.eligible,false);
 const r=await areaStart(call,c,a,a.enemies[0]);assert.equal(r.status,409);assert.equal((await r.json()).error,'area_content_pending');
},{rng:()=>0}));
test('Stage 07.2 all 25 victories, guardian gates, replay, ownership, tower side branch and prologue isolation',()=>fixture(async({call,db,b})=>{
 const c=await makeCharacter(call,'ExpansionHero'),other=await makeCharacter(call,'ExpansionOther');const a=expandedAreas[0];
 assert.equal((await areaStart(call,c,a,a.enemies[0])).status,409);
 await completePrologue(call,db,c);assert.equal((await expandedOverview(call,c)).completed,0);
 assert.equal((await areaStart(call,c,a,a.enemies[0],b)).status,404);
 assert.equal((await areaStart(call,c,expandedAreas[1],expandedAreas[1].enemies[0])).status,409);
 assert.equal((await areaStart(call,c,a,a.enemies[4])).status,409);
 assert.equal((await areaStart(call,c,a,expandedAreas[1].enemies[0])).status,400);
 assert.equal((await call('/api/combat/start',{characterId:c.id,enemyId:a.enemies[0].id,requestId:randomUUID()})).status,400);
 let r=await areaStart(call,c,a,a.enemies[0]);assert.equal(r.status,201);let e=(await r.json()).encounter;assert.equal(e.areaId,a.id);assert.equal(e.routeNode,null);
 assert.equal((await (await call('/api/combat/action',action(c,e,'flee'))).json()).encounter.status,'fled');assert.equal((await expandedOverview(call,c)).areas[0].completed,0);
 r=await areaStart(call,c,a,a.enemies[0]);e=(await r.json()).encounter;db.prepare('UPDATE characters SET level=1,xp=0,health=1 WHERE id=?').run(c.id);assert.equal((await (await call('/api/combat/action',action(c,e))).json()).encounter.status,'defeat');assert.equal((await expandedOverview(call,c)).areas[0].completed,0);db.prepare('UPDATE characters SET level=80,health=1690,mana=1308 WHERE id=?').run(c.id);
 for(const [i,z] of expandedAreas.entries()){
   assert.equal((await expandedOverview(call,c)).areas[i].status,'available');
   for(const [j,m] of z.enemies.entries()){
     db.prepare('UPDATE characters SET health=1690 WHERE id=?').run(c.id);
     const body=areaBody(c,z,m);const first=await call('/api/combat/start',body),duplicate=await call('/api/combat/start',body);assert.equal(first.status,201,await first.clone().text());const result=await first.json();assert.deepEqual(await duplicate.json(),result);await winFight(call,c,result.encounter);
     assert.equal((await expandedOverview(call,c)).areas[i].completed,j+1);
   }
   const v=await expandedOverview(call,c);assert.equal(v.completed,i+1);assert.equal(v.tower.eligible,i>=2);assert.equal(v.tower.playable,false);assert.equal(v.mainCampaignContinues,true);
 }
 const replay=await areaStart(call,c,a,a.enemies[0]);assert.equal(replay.status,201);await winFight(call,c,(await replay.json()).encounter);assert.equal((await expandedOverview(call,c)).completed,5);assert.equal((await overview(call,c)).completed,5);assert.equal((await expandedOverview(call,other)).completed,0);
},{rng:()=>0,expandedEnabled:true}));
test('Stage 07.2 real schema 5 migration preserves all old rows, receipts and active battles; enforces area provenance',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ashen-expanded-')),path=join(dir,'legacy.sqlite');
 try{let db=new DatabaseSync(path);for(const f of ['001_foundation.sql','002_auth.sql','003_characters.sql','004_combat.sql','005_route.sql'])db.exec(readFileSync(new URL('../migrations/'+f,import.meta.url),'utf8'));seed(db,'alpha','a'.repeat(64));
 db.exec("INSERT INTO characters(id,account_id,name,class_id,level,xp,gold,health,mana) VALUES ('old','alpha','Veteran','assassin',7,50,388,68,28)");
 const insert=db.prepare("INSERT INTO combat_encounters(id,start_request_id,character_id,enemy_id,enemy_name,enemy_level,enemy_health,enemy_max_health,enemy_attack,enemy_defense,enemy_evasion,xp_reward,gold_reward,status,route_node) VALUES (?,?,'old','ash_wolf','Ash Wolf',1,?,44,8,1,0.08,34,11,?,?)");insert.run('story','req1',0,'victory',1);insert.run('hunt','req2',0,'victory',null);insert.run('active','req3',44,'active',null);
 db.prepare('INSERT INTO combat_request_receipts(request_id,account_id,payload_hash,status_code,response_json) VALUES (?,?,?,?,?)').run('req1','alpha','a'.repeat(64),201,'{"ok":true}');
 const tables=['characters','credentials','sessions','combat_request_receipts','combat_encounters'];const snapshot=()=>tables.map(t=>db.prepare(`SELECT * FROM ${t}`).all());const before=snapshot();db.close();db=openDatabase(path);const after=snapshot();assert.deepEqual(after.slice(0,4),before.slice(0,4));assert.deepEqual(after[4].map(({area_id,tower_floor,hunt_id,...row})=>{assert.equal(area_id,null);assert.equal(tower_floor,null);assert.equal(hunt_id,null);return row;}),before[4].map(r=>({...r})));
 assert.throws(()=>db.exec("UPDATE combat_encounters SET enemy_id='cinderback_boar' WHERE id='hunt'"));assert.throws(()=>db.exec("UPDATE combat_encounters SET enemy_id='cinderback_boar',area_id='drowned_hollow' WHERE id='hunt'"));assert.throws(()=>db.exec("UPDATE combat_encounters SET enemy_id='cinderback_boar',area_id='blackened_treeline' WHERE id='story'"));assert.throws(()=>db.exec("UPDATE combat_encounters SET enemy_id='tower_rift_hound',tower_floor=1,route_node=NULL,area_id=NULL WHERE id='hunt'"));
 assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');db.close();db=openDatabase(path);assert.equal(db.prepare('SELECT max(version) AS v FROM schema_migrations').get().v,46);db.close();}finally{rmSync(dir,{recursive:true,force:true});}
});

test('Potions: buy once, consume a turn, persist stock, cap recovery and two uses; reject forged/stale requests',()=>fixture(async({db,call,b})=>{
 const c=await makeCharacter(call,'PotionHero');db.prepare('UPDATE characters SET gold=5000,health=40,mana=1 WHERE id=?').run(c.id);
 const buy={characterId:c.id,potionId:'health',quantity:5,requestId:randomUUID()};
 assert.equal((await call('/api/combat/potion-buy',buy,b)).status,404);
 assert.equal((await call('/api/combat/potion-buy',{...buy,price:0})).status,400);
 assert.equal((await call('/api/combat/potion-buy',{...buy,quantity:99})).status,400);
 const purchase=await call('/api/combat/potion-buy',buy);assert.equal(purchase.status,200);const bought=await purchase.json();assert.equal(bought.goldSpent,265);assert.deepEqual(await (await call('/api/combat/potion-buy',buy)).json(),bought);
 assert.equal((await call('/api/combat/potion-buy',{...buy,potionId:'mana',requestId:randomUUID()})).status,200);
 const {result:{encounter:e}}=await start(call,c);
 assert.equal((await call('/api/combat/potion-buy',{...buy,requestId:randomUUID()})).status,409);
 const drink=action(c,e,'potion',{potionId:'health'});assert.equal((await call('/api/combat/action',drink,b)).status,404);
 const used=await call('/api/combat/action',drink);assert.equal(used.status,200);const first=await used.json();assert.equal(first.encounter.turn,1);assert.equal(first.encounter.enemy.health,e.enemy.health);assert.match(first.events[0],/restore 28 health/);assert.ok(first.events.some(x=>x.includes('hits you')));assert.deepEqual(await (await call('/api/combat/action',drink)).json(),first);
 assert.equal((await call('/api/combat/action',{...drink,requestId:randomUUID()})).status,409);
 const mana=await call('/api/combat/action',action(c,first.encounter,'potion',{potionId:'mana'}));assert.equal(mana.status,200);const second=await mana.json();assert.equal(second.encounter.turn,2);
 const overview=await (await call('/api/combat?characterId='+c.id)).json();assert.equal(overview.potions.remaining,0);assert.deepEqual(overview.potions.items.map(x=>x.quantity),[4,4]);
 const third=await call('/api/combat/action',action(c,second.encounter,'potion',{potionId:'health'}));assert.equal(third.status,409);assert.equal((await third.json()).error,'potion_battle_limit');assert.equal(db.prepare('SELECT quantity FROM character_consumables WHERE character_id=? AND potion_id=?').get(c.id,'health').quantity,4);
}));

test('Potions: full resource and empty stock do not consume a turn; restoration is capped at maximum',()=>fixture(async({db,call})=>{
 const c=await makeCharacter(call,'FullPotion');db.prepare('UPDATE characters SET gold=1000 WHERE id=?').run(c.id);
 assert.equal((await call('/api/combat/potion-buy',{characterId:c.id,potionId:'mana',quantity:1,requestId:randomUUID()})).status,200);
 const {result:{encounter:e}}=await start(call,c);
 const empty=await call('/api/combat/action',action(c,e,'potion',{potionId:'health'}));assert.equal((await empty.json()).error,'potion_empty');
 const full=await call('/api/combat/action',action(c,e,'potion',{potionId:'mana'}));assert.equal((await full.json()).error,'restore_not_needed');
 assert.equal(db.prepare('SELECT turn FROM combat_encounters WHERE id=?').get(e.id).turn,0);
 db.prepare('UPDATE characters SET mana=mana-1 WHERE id=?').run(c.id);
 const used=await call('/api/combat/action',action(c,e,'potion',{potionId:'mana'}));assert.equal(used.status,200);const result=await used.json();assert.equal(result.character.stats.mana,result.character.stats.maxMana);assert.equal(result.encounter.turn,1);
}));


test('Class Mana growth and mastery remain distinct, bounded and server-owned across levels',()=>{
 const ids=['warrior','mage','ranger','assassin','necromancer','paladin'];
 for(const level of [1,10,20,31,35,50,75,100]){
  const pools=Object.fromEntries(ids.map(id=>[id,maximumMana(id,level)]));
  assert.ok(pools.mage>pools.necromancer&&pools.necromancer>pools.paladin);
  assert.ok(pools.paladin>Math.max(pools.warrior,pools.ranger,pools.assassin));
  for(const id of ids){const a=classAbility(id,level);assert.ok(a.manaCost>0&&a.rank>=1&&a.rank<=6);assert.ok(Math.floor(pools[id]/a.manaCost)>=4);assert.equal(maximumMana(id,level,10)-pools[id],['mage','necromancer'].includes(id)?30:20);}
 }
 assert.deepEqual([1,9,10,19,20,34,35,49,50,74,75,100].map(l=>classAbility('assassin',l).rank),[1,1,2,2,3,3,4,4,5,5,6,6]);
 assert.equal(classAbility('assassin',31).manaCost,20);assert.equal(classAbility('assassin',31).powerBonusPercent,8);assert.equal(maximumMana('assassin',31,13),160);assert.equal(maximumMana('mage',31),266);
});

test('Existing active fight clamps legacy MP, spends ranked cost and rejects exhausted casts without a turn; basic attack still works',()=>fixture(async({db,call})=>{
 const c=await makeCharacter(call,'MasteryHero','assassin');
 db.prepare('UPDATE characters SET level=31,xp=0,health=710,mana=999 WHERE id=?').run(c.id);
 const {result}=await start(call,c);let e=result.encounter;
 const cap=maximumMana('assassin',31),a=classAbility('assassin',31);
 assert.equal(result.character.stats.mana,cap);assert.equal(db.prepare('SELECT mana FROM characters WHERE id=?').get(c.id).mana,cap);
 db.prepare('UPDATE combat_encounters SET enemy_health=10000,enemy_max_health=10000,enemy_defense=0,enemy_attack=1,enemy_evasion=0 WHERE id=?').run(e.id);
 // Simulate an active encounter saved before the balance patch.
 db.prepare('UPDATE characters SET mana=999 WHERE id=?').run(c.id);
 let state=await (await call('/api/combat?characterId='+c.id)).json();assert.equal(state.ability.rank,3);assert.equal(state.ability.nextRankLevel,35);assert.equal(state.ability.manaCost,a.manaCost);assert.equal(state.character.stats.mana,cap);
 const req=action(c,e,'ability',{abilityId:a.id});
 const first=await call('/api/combat/action',req);assert.equal(first.status,200);let r=await first.json();assert.equal(r.character.stats.mana,cap-a.manaCost);
 const expected=Math.floor((72*1.35+66*.6+5)*1.08+2);assert.equal(r.encounter.enemy.health,10000-expected);
 assert.deepEqual(await (await call('/api/combat/action',req)).json(),r);
 for(let i=1;i<Math.floor(cap/a.manaCost);i++){const basic=await call('/api/combat/action',action(c,r.encounter));assert.equal(basic.status,200);r=await basic.json();const res=await call('/api/combat/action',action(c,r.encounter,'ability',{abilityId:a.id}));assert.equal(res.status,200);r=await res.json();}
 const mana=r.character.stats.mana,turn=r.encounter.turn;assert.ok(mana<a.manaCost);
 const fail=await call('/api/combat/action',action(c,r.encounter,'ability',{abilityId:a.id}));assert.equal(fail.status,409);assert.equal((await fail.json()).error,'insufficient_mana');assert.equal(db.prepare('SELECT turn FROM combat_encounters WHERE id=?').get(e.id).turn,turn);assert.equal(db.prepare('SELECT mana FROM characters WHERE id=?').get(c.id).mana,mana);
 const basic=await call('/api/combat/action',action(c,r.encounter));assert.equal(basic.status,200);r=await basic.json();assert.equal(r.character.stats.mana,mana);assert.equal(r.encounter.turn,turn+1);
}));

test('Milestones combine actual stat deltas, multiple levels, mastery and newly earned titles; receipt replay is atomic and history is hero-scoped',()=>fixture(async({db,call,b})=>{
 const c=await makeCharacter(call,'MilestoneHero','assassin'), sibling=await makeCharacter(call,'SiblingHero');
 db.prepare('UPDATE characters SET level=9,xp=899 WHERE id=?').run(c.id);
 const {result:initial}=await start(call,c);
 db.prepare('UPDATE combat_encounters SET enemy_health=1,xp_reward=1001 WHERE id=?').run(initial.encounter.id);
 const body=action(c,initial.encounter),r=await call('/api/combat/action',body);assert.equal(r.status,200);const result=await r.json(),m=result.milestone;
 assert.equal(m.level.from,9);assert.equal(m.level.to,11);assert.deepEqual(result.reward.levelsGained,[10,11]);
 assert.deepEqual(m.level.stats.map(s=>[s.key,s.to-s.from]),[['maxHealth',40],['maxMana',6],['strength',4],['dexterity',4],['intelligence',4],['vitality',4]]);
 assert.deepEqual(m.mastery,{name:'Shadow Strike',from:1,to:2,oldPower:0,newPower:4,oldCost:10,newCost:15,nextRankLevel:20});
 assert.deepEqual(m.achievements.map(a=>a.title),['Ashborn','Flamekeeper']);assert.deepEqual(m.rewards,[]);
 assert.deepEqual(await (await call('/api/combat/action',body)).json(),result);
 assert.equal(db.prepare('SELECT count(*) n FROM character_milestones').get().n,1);
 const history=(await (await call('/api/combat?characterId='+c.id)).json()).milestones;assert.deepEqual(history,[m]);
 assert.deepEqual((await (await call('/api/combat?characterId='+sibling.id)).json()).milestones,[]);
 assert.equal((await call('/api/combat?characterId='+c.id,undefined,b)).status,404);
 const next=await start(call,c);db.prepare('UPDATE combat_encounters SET enemy_health=1,xp_reward=0 WHERE id=?').run(next.result.encounter.id);
 const replay=await (await call('/api/combat/action',action(c,next.result.encounter))).json();assert.equal(replay.milestone,undefined);
 assert.equal((await call('/api/characters/delete',{characterId:c.id,confirmName:c.name,confirmDelete:true})).status,200);
 assert.equal(db.prepare('SELECT count(*) n FROM character_milestones').get().n,0);assert.ok(db.prepare('SELECT id FROM characters WHERE id=?').get(sibling.id));
}));

test('Level gains refill both resources to new maxima; ordinary and level-cap victories do not; retries do not refill again',()=>fixture(async({db,call})=>{
 const c=await makeCharacter(call,'RestorationHero','assassin');
 db.prepare('UPDATE characters SET level=9,xp=899,health=20,mana=1 WHERE id=?').run(c.id);
 let {result}=await start(call,c);db.prepare('UPDATE combat_encounters SET enemy_health=1,xp_reward=1001 WHERE id=?').run(result.encounter.id);
 const body=action(c,result.encounter),res=await call('/api/combat/action',body);assert.equal(res.status,200);let victory=await res.json();assert.deepEqual(victory.reward.levelsGained,[10,11]);assert.equal(victory.character.stats.health,victory.character.stats.maxHealth);assert.equal(victory.character.stats.mana,victory.character.stats.maxMana);assert.ok(victory.events.includes('Health and Mana fully restored.'));
 db.prepare('UPDATE characters SET health=19,mana=2 WHERE id=?').run(c.id);assert.deepEqual(await (await call('/api/combat/action',body)).json(),victory);assert.equal(db.prepare('SELECT health FROM characters WHERE id=?').get(c.id).health,19);
 for(const level of [11,100]){db.prepare('UPDATE characters SET level=?,xp=0,health=19,mana=2 WHERE id=?').run(level,c.id);({result}=await start(call,c));db.prepare('UPDATE combat_encounters SET enemy_health=1,xp_reward=1 WHERE id=?').run(result.encounter.id);victory=await (await call('/api/combat/action',action(c,result.encounter))).json();assert.deepEqual(victory.reward.levelsGained,[]);assert.equal(victory.character.stats.health,19);assert.equal(victory.character.stats.mana,2);assert.ok(!victory.events.includes('Health and Mana fully restored.'));}
 }));

// Stage 09.8I: authenticated settlement checks, not natural difficulty simulations.
 test('Demon Trial replay gold settles exactly once; no repeat XP, no retroactive reward, no payment for flee',()=>fixture(async({db,call})=>{
  const {frontierAreas}=await import('../src/frontier.mjs');const {routeNodes}=await import('../src/route.mjs');const {demonTrialRewards,demonReplayGold}=await import('../src/demon-trials.mjs');
  const c=await makeCharacter(call,'TrialHero','warrior');
  db.prepare('UPDATE characters SET level=95,health=1000,gold=10000 WHERE id=?').run(c.id);
  const insert=db.prepare(`INSERT INTO combat_encounters(id,start_request_id,character_id,enemy_id,enemy_name,enemy_level,enemy_health,enemy_max_health,enemy_attack,enemy_defense,enemy_evasion,xp_reward,gold_reward,status,route_node,area_id) VALUES(?,?,?,?,?,1,0,10,1,1,0,0,0,'victory',?,?)`);
  for(const n of routeNodes)insert.run(randomUUID(),randomUUID(),c.id,n.enemyId,n.enemyId,n.id,null);
  for(const a of [...expandedAreas,...frontierAreas.slice(0,-1)])for(const e of a.enemies)insert.run(randomUUID(),randomUUID(),c.id,e.id,e.name,null,a.id);
  const startTrial=async()=>{const r=await call('/api/combat/start',{characterId:c.id,areaId:'demon_trials',enemyId:'demon_ashmaw',requestId:randomUUID()});assert.equal(r.status,201,await r.clone().text());return (await r.json()).encounter;};
  const gold=()=>db.prepare('SELECT gold FROM characters WHERE id=?').get(c.id).gold;
  const win=async(e)=>{db.prepare('UPDATE combat_encounters SET enemy_health=1,enemy_defense=0,enemy_evasion=0 WHERE id=?').run(e.id);const body=action(c,e);const r=await call('/api/combat/action',body);assert.equal(r.status,200,await r.clone().text());const result=await r.json();assert.equal(result.encounter.status,'victory');return {body,result};};
  let e=await startTrial();assert.equal(e.goldReward,3900);let before=gold();const first=await win(e);assert.equal(first.result.reward.gold,3900);assert.equal(gold()-before,3900);assert.equal(demonTrialRewards(db,c.id).earned,3);
  e=await startTrial();assert.equal(e.goldReward,demonReplayGold.demon_ashmaw);assert.equal(e.xpReward,0);before=gold();
  // Simulate an in-flight replay started under 8F1, whose stored gold reward was zero.
  db.prepare('UPDATE combat_encounters SET gold_reward=0 WHERE id=?').run(e.id);
  const replay=await win(e);assert.equal(replay.result.reward.gold,1750);assert.equal(replay.result.reward.xp,0);assert.equal(gold()-before,1750);assert.equal(demonTrialRewards(db,c.id).earned,4);
  assert.deepEqual(await(await call('/api/combat/action',replay.body)).json(),replay.result);assert.equal(gold()-before,1750);assert.equal(demonTrialRewards(db,c.id).earned,4);
  assert.equal(db.prepare('SELECT gold_reward FROM combat_encounters WHERE id=?').get(e.id).gold_reward,1750);
  e=await startTrial();before=gold();const flee=await call('/api/combat/action',action(c,e,'flee'));assert.equal(flee.status,200,await flee.clone().text());assert.equal((await flee.json()).encounter.status,'fled');assert.equal(gold(),before);assert.equal(demonTrialRewards(db,c.id).earned,4);
 },{rng:()=>0,expandedEnabled:true}));
