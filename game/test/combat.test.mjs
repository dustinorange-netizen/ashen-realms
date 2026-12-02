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
import { handle } from '../src/app.mjs';

const origin='http://127.0.0.1:8787', now=1700000000000;
const hash=t=>createHash('sha256').update(t).digest('hex');
function seed(db,id,token,expiry=now+60000){
  db.prepare('INSERT INTO accounts(id) VALUES (?)').run(id);
  db.prepare('INSERT INTO credentials(account_id,username,salt,password_hash) VALUES (?,?,?,?)')
    .run(id,id+'user','0'.repeat(32),'0'.repeat(128));
  db.prepare('INSERT INTO sessions(token_hash,account_id,expires_at) VALUES (?,?,?)').run(hash(token),id,expiry);
}
async function fixture(fn,{rng=()=>0.5}={}){
  const db=openDatabase(':memory:'),a='a'.repeat(64),b='b'.repeat(64);
  seed(db,'alpha',a);seed(db,'bravo',b);
  let time=now;
  const clock=()=>time,auth=createAuth(db,{clock}),characters=createCharacters(db,{clock}),combat=createCombat(db,{clock,rng});
  const call=(path,body,token=a,opts={})=>{
    const method=opts.method??(body===undefined?'GET':'POST');
    const headers={...(token?{cookie:'ashen_session='+token}:{}),...(body===undefined?{}:{origin,'content-type':'application/json'}),...opts.headers};
    return handle(new Request(origin+path,{method,headers,...(body===undefined?{}:{body:JSON.stringify(body)})}),
      {origin,auth,characters,combat,health:()=>true,assets:{}});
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
    assert.equal(db.prepare('SELECT max(version) AS v FROM schema_migrations').get().v,4);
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
