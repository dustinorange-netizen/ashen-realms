import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID,createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {openDatabase} from '../src/db.mjs';
import {skillSnapshot,allocateSkill,resetSkills} from '../src/skills.mjs';
import {savedCharacterView} from '../src/characters.mjs';
import {classAbility,secondaryAbility} from '../src/progression.mjs';
import {createCombat} from '../src/combat.mjs';
import {handle} from '../src/app.mjs';
const origin='http://127.0.0.1:8787',now=1700000000000,token='a'.repeat(64);
function setup(){const db=openDatabase(':memory:');db.exec("INSERT INTO accounts(id) VALUES ('a')");db.prepare('INSERT INTO credentials(account_id,username,salt,password_hash) VALUES (?,?,?,?)').run('a','testuser','0'.repeat(32),'0'.repeat(128));db.prepare('INSERT INTO sessions(token_hash,account_id,expires_at) VALUES (?,?,?)').run(createHash('sha256').update(token).digest('hex'),'a',now+60000);return db;}
function hero(db,cls,branch=null,rank=3){const id=randomUUID();db.prepare('INSERT INTO characters(id,account_id,name,class_id,level,health,mana,gold,xp) VALUES (?,?,?,?,50,200,80,100,0)').run(id,'a','Hero_'+id.slice(0,8),cls);const h=db.prepare('SELECT * FROM characters WHERE id=?').get(id);if(branch!==null){for(let i=0;i<3;i++)assert.equal(allocateSkill(db,h,`${cls}_${branch}_0`,i),null);for(let i=0;i<rank;i++)assert.equal(allocateSkill(db,h,`${cls}_${branch}_1`,i),null);}return h;}
async function battle(db,h,{action='attack',rolls=[0,0.9,0,0.99],abilityId,enemyHealth=1000,enemyDefense=20,enemyAttack=100,evasion=0.35,mana}={}){let i=0;const combat=createCombat(db,{clock:()=>now,rng:()=>rolls[i++]??0.99});const call=async(path,body)=>{const res=await handle(new Request(origin+path,{method:body?'POST':'GET',headers:{cookie:'ashen_session='+token,...(body?{origin,'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})}),{origin,combat,health:()=>true,assets:{}});return {status:res.status,data:await res.json()};};if(mana!==undefined)db.prepare('UPDATE characters SET mana=? WHERE id=?').run(mana,h.id);const begin=await call('/api/combat/start',{characterId:h.id,enemyId:'ash_wolf',requestId:randomUUID()});assert.equal(begin.status,201,JSON.stringify(begin));db.prepare('UPDATE combat_encounters SET enemy_health=?,enemy_max_health=?,enemy_defense=?,enemy_attack=?,enemy_evasion=? WHERE id=?').run(enemyHealth,enemyHealth,enemyDefense,enemyAttack,evasion,begin.data.encounter.id);const state=(await call('/api/combat?characterId='+h.id)).data;const body={characterId:h.id,encounterId:begin.data.encounter.id,expectedTurn:0,action,requestId:randomUUID(),...(action==='ability'?{abilityId:abilityId??state.ability.id}:{})};const result=await call('/api/combat/action',body);return {state,result,body,call,damage:enemyHealth-(result.data.encounter?.enemy.health??enemyHealth)};}

function unlock(db,cls,level=50){const h=hero(db,cls);db.prepare('UPDATE characters SET level=? WHERE id=?').run(level,h.id);h.level=level;for(let i=0;i<3;i++)assert.equal(allocateSkill(db,h,`${cls}_1_0`,i),null);return h;}
const alternate=(db,h)=>secondaryAbility(h.class_id,h.level,skillSnapshot(db,h));
test('Six tactical abilities use existing rank budget and level gate; respec locks them again',()=>{const db=setup();try{const ids=new Set();for(const cls of ['warrior','mage','ranger','assassin','necromancer','paladin']){const h=hero(db,cls);assert.equal(alternate(db,h).reason,'ability_prerequisite');const u=unlock(db,cls,20);const a=alternate(db,u);assert.equal(a.unlocked,true);ids.add(a.id);assert.equal(skillSnapshot(db,u).spent,3);assert.equal(skillSnapshot(db,u).available,1);assert.equal(resetSkills(db,u,skillSnapshot(db,u).buildToken),null);assert.equal(alternate(db,u).unlocked,false);const low=unlock(db,cls,15);assert.equal(alternate(db,low).reason,'ability_level_locked');}assert.equal(ids.size,6);}finally{db.close();}});
test('Server rejects locked, foreign-class and insufficient-Mana tactical actions without changing the turn or resources',async()=>{const db=setup();try{for(const [h,id,mana,error] of [[hero(db,'mage'),'frost_lance',80,'ability_prerequisite'],[unlock(db,'mage',15),'frost_lance',80,'ability_level_locked'],[unlock(db,'mage'),'veil_cut',80,'invalid_ability'],[unlock(db,'mage'),'frost_lance',0,'insufficient_mana']]){const a=await battle(db,h,{action:'ability',abilityId:id,mana});assert.equal(a.result.data.error,error);const after=(await a.call('/api/combat?characterId='+h.id)).data;assert.equal(after.encounter.turn,0);assert.equal(after.character.stats.mana,mana);assert.equal(after.encounter.enemy.health,1000);}}finally{db.close();}});
test('Guarded Slash and Aegis Strike halve the immediate hit, spend Mana once, and do not heal',async()=>{const db=setup();try{for(const cls of ['warrior','paladin']){const h=unlock(db,cls),a=await battle(db,h,{action:'ability',abilityId:alternate(db,h).id,rolls:[0,0.9,0,0,0]});assert.equal(a.result.status,200);const stats=a.state.character.stats;assert.equal(stats.health-a.result.data.character.stats.health,Math.ceil(Math.max(1,100-Math.floor(stats.vitality*0.12)-(stats.defense??0))/2));assert.equal(a.result.data.character.stats.mana,stats.mana-a.state.secondaryAbility.manaCost);assert.equal(a.result.data.encounter.turn,1);assert.deepEqual(await a.call('/api/combat/action',a.body),a.result);assert.equal((await a.call('/api/combat/action',{...a.body,requestId:randomUUID()})).data.error,'stale_turn');}}finally{db.close();}});
test('Frost Lance, Pinning Shot and Veil Cut affect only a successful immediate counterattack; a miss grants no protection',async()=>{const db=setup();try{for(const cls of ['mage','ranger','assassin']){const h=unlock(db,cls),a=await battle(db,h,{action:'ability',abilityId:alternate(db,h).id,rolls:[0,0.9,0,0.55,0]});assert.equal(a.result.status,200);assert.ok(a.damage>0);assert.equal(a.result.data.character.stats.health,a.state.character.stats.health);assert.ok(a.result.data.events.includes('Ash Wolf misses.'));const h2=unlock(db,cls),b=await battle(db,h2,{action:'ability',abilityId:alternate(db,h2).id,rolls:[0.999,0.55,0]});assert.equal(b.damage,0);assert.ok(b.result.data.character.stats.health<b.state.character.stats.health);}}finally{db.close();}});
test('Bone Spear uses its own penetration and no healing; tactical victory grants ordinary rewards exactly once',async()=>{const db=setup();try{const h=unlock(db,'necromancer'),a=await battle(db,h,{action:'ability',abilityId:'bone_spear',rolls:[0,0.9,0,0.99]});const s=a.state.character.stats;assert.equal(a.damage,Math.max(1,Math.floor((s.intelligence*1.55+5)*0.85*1.08+(s.weaponPower??0))-14));assert.equal(a.result.data.character.stats.health,s.health);const b=await battle(db,unlock(db,'necromancer'),{action:'ability',abilityId:'bone_spear',enemyHealth:1});assert.deepEqual(b.result.data.reward,{xp:34,gold:11,levelsGained:[]});assert.deepEqual(await b.call('/api/combat/action',b.body),b.result);}finally{db.close();}});
test('Battle beat selects the tactical ability name and uses existing animation routing, including misses and victory',()=>{const source=readFileSync(new URL('../public/app.js',import.meta.url),'utf8');const code=source.slice(source.indexOf('const abilityFx ='),source.indexOf('const assassinPoseFiles'))+source.slice(source.indexOf('function damageFrom('),source.indexOf('function addBattleAtmosphere('))+'\n deriveBattleBeat';const beat=runInNewContext(code);const a={id:'veil_cut',name:'Veil Cut'},e={status:'active',enemy:{name:'Ash Wolf'},lastEvents:['Veil Cut deals 25 damage.','Ash Wolf misses.']};assert.equal(beat(e,a,true).abilityId,'shadow');assert.equal(beat(e,a,true).outgoingDamage,25);assert.equal(beat({...e,lastEvents:['Veil Cut misses.']},a,true).banner,'Veil Cut · MISSED');assert.equal(beat({...e,status:'victory'},a,true).heroMotion,'ability');assert.match(source,/deriveBattleBeat\(e,usedAlternate\?alternate:data.ability,animate\)/);assert.match(source,/disabled:!alternate.unlocked\|\|alternateCooldown>0\|\|alternateLow/);});

test('Night Pierce unlocks on the offensive branch and enforces eligibility, Mana and independent recovery',async()=>{
 const db=setup();
 try {
  for(const [h,error] of [[hero(db,'warrior',0),'invalid_ability'],[hero(db,'assassin'),'ability_prerequisite']]){
   const a=await battle(db,h,{action:'ability',abilityId:'night_pierce'});
   assert.equal(a.result.data.error,error);
   const after=(await a.call('/api/combat?characterId='+h.id)).data;
   assert.equal(after.encounter.turn,0);
   assert.equal(after.character.stats.mana,a.state.character.stats.mana);
  }
  const low=hero(db,'assassin',0);
  db.prepare('UPDATE characters SET level=39 WHERE id=?').run(low.id);
  assert.equal((await battle(db,low,{action:'ability',abilityId:'night_pierce'})).result.data.error,'ability_level_locked');
  const h=hero(db,'assassin',0);
  const a=await battle(db,h,{action:'ability',abilityId:'night_pierce'});
  assert.equal(a.result.status,200);
  assert.equal(a.state.offensiveAbility.prerequisiteName,'Keen Blades');
  assert.equal(a.state.secondaryAbility.unlocked,false);
  assert.ok(a.result.data.events.some(line=>line.startsWith('Night Pierce deals ')));
  assert.equal(a.result.data.character.stats.mana,a.state.character.stats.mana-a.state.offensiveAbility.manaCost);
  assert.deepEqual(a.result.data.encounter.abilityCooldowns,{night_pierce:3});
  assert.deepEqual(await a.call('/api/combat/action',a.body),a.result);
  const retry={...a.body,expectedTurn:1,requestId:randomUUID()};
  const blocked=await a.call('/api/combat/action',retry);
  assert.equal(blocked.data.error,'ability_cooldown');
  assert.equal(blocked.data.remainingTurns,3);
 }finally{db.close();}
});

test('Every offensive technique has its own branch gate, cast, Mana cost and cooldown',async()=>{
 const db=setup();
 try{
  for(const [cls,id,skill] of [
   ['warrior','sundering_cleave','Heavy Blows'],
   ['mage','runic_burst','Arcane Focus'],
   ['ranger','eagle_eye_shot','Sharpened Aim'],
   ['necromancer','grave_rupture','Soul Focus'],
   ['paladin','judgment_strike','Holy Force']
  ]){
   const locked=await battle(db,hero(db,cls,1),{action:'ability',abilityId:id});
   assert.equal(locked.result.data.error,'ability_prerequisite');
   const a=await battle(db,hero(db,cls,0),{action:'ability',abilityId:id});
   const ability=a.state.offensiveAbility;
   assert.equal(ability.prerequisiteName,skill);
   assert.equal(ability.minLevel,40);
   assert.equal(a.result.status,200);
   assert.ok(a.result.data.events.some(e=>e.startsWith(ability.name+' ')&&e.endsWith('damage.')));
   assert.equal(a.result.data.character.stats.mana,a.state.character.stats.mana-ability.manaCost);
   assert.deepEqual(a.result.data.encounter.abilityCooldowns,{[id]:3});
   assert.equal(a.result.data.character.stats.health,a.state.character.stats.health);
  }
 }finally{db.close();}
});

test('Eagle Eye Shot can hit and Judgment Strike can crit at rolls just above the normal threshold',async()=>{
 const db=setup();
 try{
  const ranger=await battle(db,hero(db,'ranger',0),{action:'ability',abilityId:'eagle_eye_shot',rolls:[0.83,0.9,0,0.99]});
  assert.ok(ranger.damage>0);
  const h=hero(db,'paladin',0,0);
  const sample=await battle(db,hero(db,'paladin',0,0));
  const betweenThresholds=0.11+sample.state.character.stats.dexterity*0.003;
  const basic=await battle(db,hero(db,'paladin',0,0),{action:'ability',rolls:[0,betweenThresholds,0,0.99]});
  const a=await battle(db,h,{action:'ability',abilityId:'judgment_strike',rolls:[0,betweenThresholds,0,0.99]});
  assert.ok(!basic.result.data.events.some(e=>e.includes('critical hit')));
  assert.ok(a.result.data.events.some(e=>e.startsWith('Judgment Strike critical hit')));
 }finally{db.close();}
});
