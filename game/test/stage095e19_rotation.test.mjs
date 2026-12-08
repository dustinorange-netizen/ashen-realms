import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID,createHash} from 'node:crypto';
import {openDatabase} from '../src/db.mjs';
import {journalSnapshot} from '../src/journal.mjs';
import {createCombat} from '../src/combat.mjs';
import {handle} from '../src/app.mjs';
const day='2026-12-14',origin='http://127.0.0.1:8787';
function seed(db){const id=randomUUID(),sibling=randomUUID(),token='a'.repeat(64);db.exec("INSERT INTO accounts(id) VALUES ('a')");db.prepare('INSERT INTO credentials(account_id,username,salt,password_hash) VALUES (?,?,?,?)').run('a','rotationuser','0'.repeat(32),'0'.repeat(128));db.prepare('INSERT INTO sessions(token_hash,account_id,expires_at) VALUES (?,?,?)').run(createHash('sha256').update(token).digest('hex'),'a',9999999999999);for(const [hero,name] of [[id,'RotationHero'],[sibling,'SiblingHero']])db.prepare("INSERT INTO characters(id,account_id,name,class_id,level,health,mana,gold) VALUES (?,'a',?,'warrior',1,100,20,100)").run(hero,name);return {id,sibling,token};}
function fight(db,hero,{date=day+' 01:00:00',status='victory',potion=false,enemy='ash_wolf'}={}){const id=randomUUID();db.prepare(`INSERT INTO combat_encounters(id,character_id,enemy_id,enemy_name,enemy_level,enemy_health,enemy_max_health,enemy_attack,enemy_defense,enemy_evasion,xp_reward,gold_reward,status,completed_at,start_request_id) VALUES (?,?,?,?,1,0,44,8,1,0,34,11,?,?,?)`).run(id,hero,enemy,enemy,status,date,randomUUID());if(potion)db.prepare('INSERT INTO encounter_potion_usage(encounter_id,used) VALUES (?,1)').run(id);}
const at=(db,id,date)=>journalSnapshot(db,{id,level:1},Date.parse(date));
const daily=j=>j.quests.find(q=>q.id==='variety');const weekly=j=>j.weeklyQuests.find(q=>q.id==='weekly_variety');
test('Calendar rotations are fixed within UTC periods, retain stable claim slots, and do not change reward caps or require new regions',()=>{const db=openDatabase(':memory:');try{const {id,sibling}=seed(db);const baseline=at(db,id,'2026-12-06T23:59:59Z');assert.equal(daily(baseline).name,'Across the Wilds');assert.equal(weekly(baseline).name,'Chronicle of the Wilds');const expected=['Across the Wilds','Steel and Resolve','Across the Wilds','Steel and Resolve'];for(let d=7;d<=10;d++){const date=`2026-12-${String(d).padStart(2,'0')}`;const a=at(db,id,date+'T00:00:00Z'),b=at(db,sibling,date+'T23:59:59Z');assert.equal(daily(a).name,expected[d-7]);assert.deepEqual(daily(a),daily(b));assert.equal(a.quests.length,5);assert.equal(a.quests.reduce((n,q)=>n+q.gold,0),170);assert.equal(a.weeklyQuests.reduce((n,q)=>n+q.gold,0),340);assert.deepEqual(a.quests.map(q=>q.id),baseline.quests.map(q=>q.id));}for(const [date,name] of [['2026-12-07','Chronicle of the Wilds'],['2026-12-14','The Unbroken Vigil'],['2026-12-21','Days of Adventure'],['2026-12-28','The Unspent Flask']])assert.equal(weekly(at(db,id,date+'T00:00:00Z')).name,name);assert.equal(weekly(at(db,id,'2026-12-20T23:59:59Z')).name,'The Unbroken Vigil');assert.equal(db.prepare('SELECT max(version) v FROM schema_migrations').get().v,46);}finally{db.close();}});
test('Potion-free rotations count only eligible wins, reject premature and duplicate claims, preserve earlier claims and reset at boundaries',async()=>{const db=openDatabase(':memory:');try{const {id,sibling,token}=seed(db);let now=Date.parse(day+'T12:00:00Z');const combat=createCombat(db,{clock:()=>now});const call=async(path,body)=>{const res=await handle(new Request(origin+path,{method:body?'POST':'GET',headers:{cookie:'ashen_session='+token,...(body?{origin,'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})}),{origin,combat,health:()=>true,assets:{}});return {status:res.status,data:await res.json()};};const get=async()=>(await call('/api/combat?characterId='+id)).data;const post=body=>call('/api/combat/quest-claim',body);const claim=(questId,extra={})=>({characterId:id,questId,day,requestId:randomUUID(),...extra});
for(let i=0;i<3;i++)fight(db,id);fight(db,id,{potion:true});fight(db,id,{status:'defeat'});fight(db,id,{status:'fled'});fight(db,id,{date:'2026-12-13 23:59:59'});fight(db,id,{date:'2026-12-21 00:00:00'});fight(db,sibling);assert.equal(daily((await get()).journal).progress,3);assert.equal(weekly((await get()).journal).progress,3);assert.equal((await post(claim('variety'))).status,409);assert.equal((await post(claim('weekly_variety'))).status,409);fight(db,id);const req=claim('variety');const won=await post(req);assert.equal(won.status,200);assert.equal(won.data.character.gold,150);assert.deepEqual(await post(req),won);assert.equal((await post(claim('variety'))).status,409);for(let i=0;i<8;i++)fight(db,id);assert.equal(weekly((await get()).journal).progress,12);assert.equal((await post(claim('weekly_variety'))).data.character.gold,240);assert.equal((await post(claim('weekly_variety'))).status,409);db.prepare('INSERT INTO daily_quest_claims VALUES (?,?,?)').run(sibling,day,'variety');const old=daily(at(db,sibling,day+'T12:00:00Z'));assert.equal(old.claimed,true);assert.equal(old.progress,old.target);now=Date.parse('2026-12-15T00:00:00Z');assert.equal((await post(claim('variety'))).data.error,'quest_day_changed');assert.equal(daily((await get()).journal).claimed,false);assert.equal(weekly((await get()).journal).claimed,true);now=Date.parse('2026-12-21T00:00:00Z');assert.equal((await post(claim('weekly_variety'))).data.error,'quest_week_changed');assert.equal(weekly((await get()).journal).claimed,false);assert.equal((await get()).character.gold,240);
}finally{db.close();}});
test('Weekly activity rotation counts distinct UTC victory days, not consecutive logins or repeated battles',()=>{const db=openDatabase(':memory:');try{const {id,sibling}=seed(db);for(let i=0;i<5;i++)fight(db,id,{date:'2026-12-21 01:00:00'});fight(db,id,{date:'2026-12-23 01:00:00',potion:true});fight(db,id,{date:'2026-12-24 01:00:00',status:'defeat'});fight(db,sibling,{date:'2026-12-24 01:00:00'});fight(db,id,{date:'2026-12-20 23:59:59'});fight(db,id,{date:'2026-12-28 00:00:00'});let q=weekly(at(db,id,'2026-12-26T12:00:00Z'));assert.equal(q.progress,2);assert.equal(q.target,3);fight(db,id,{date:'2026-12-26 00:00:00'});q=weekly(at(db,id,'2026-12-26T12:00:00Z'));assert.equal(q.progress,3);assert.equal(q.gold,90);}finally{db.close();}});

test('Expanded rotations preserve earlier periods and track potion-free variety and repeat foes separately',()=>{
 const db=openDatabase(':memory:');
 try{
  const {id,sibling}=seed(db);
  const victory=(date,enemy='ash_wolf',extra={})=>fight(db,id,{date,enemy,...extra});
  assert.equal(daily(at(db,id,'2026-12-21T23:59:59Z')).name,'Across the Wilds');
  assert.equal(weekly(at(db,id,'2026-12-27T23:59:59Z')).name,'Days of Adventure');
  victory('2026-12-22 01:00:00');
  victory('2026-12-22 02:00:00');
  victory('2026-12-22 03:00:00','mire_slime',{potion:true});
  victory('2026-12-22 04:00:00','thorn_stalker',{status:'defeat'});
  fight(db,sibling,{date:'2026-12-22 05:00:00',enemy:'grave_warden'});
  const checkDay=()=>daily(at(db,id,'2026-12-22T23:59:59Z'));
  assert.equal(checkDay().name,'Measured Strikes');
  assert.equal(checkDay().progress,1);
  victory('2026-12-22 06:00:00','mire_slime');
  assert.equal(checkDay().progress,2);
  for(const enemy of ['ash_wolf','ash_wolf','mire_slime','thorn_stalker'])victory('2026-12-25 01:00:00',enemy);
  const checkRepeat=()=>daily(at(db,id,'2026-12-25T23:59:59Z'));
  assert.equal(checkRepeat().name,'Know Your Foe');
  assert.equal(checkRepeat().progress,2);
  victory('2026-12-25 02:00:00','ash_wolf',{potion:true});
  assert.equal(checkRepeat().progress,3);
  for(const enemy of ['ash_wolf','ash_wolf','mire_slime','thorn_stalker','grave_warden'])victory('2026-12-28 03:00:00',enemy);
  victory('2026-12-28 04:00:00','hollow_bandit',{potion:true});
  victory('2027-01-04 00:00:00','hollow_bandit');
  const checkWeek=()=>weekly(at(db,id,'2027-01-03T23:59:59Z'));
  assert.equal(checkWeek().name,'The Unspent Flask');
  assert.equal(checkWeek().progress,4);
  victory('2027-01-03 23:59:59','hollow_bandit');
  assert.equal(checkWeek().progress,5);
  const nextPeriod=at(db,id,'2027-01-25T00:00:00Z');
  assert.equal(weekly(nextPeriod).name,'Pattern of Victory');
  assert.equal(weekly(nextPeriod).target,10);
  assert.equal(nextPeriod.quests.reduce((total,q)=>total+q.gold,0),170);
  assert.equal(nextPeriod.weeklyQuests.reduce((total,q)=>total+q.gold,0),1090);
 }finally{db.close();}
});
