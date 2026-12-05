import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID,createHash} from 'node:crypto';
import {readFileSync,readdirSync,mkdtempSync,rmSync,cpSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createServer} from 'node:net';
import {setTimeout as delay} from 'node:timers/promises';
import {DatabaseSync} from 'node:sqlite';
import {runInNewContext} from 'node:vm';
import {openDatabase} from '../src/db.mjs';
import {skillSnapshot,allocateSkill,resetSkills} from '../src/skills.mjs';
import {savedCharacterView,createCharacters} from '../src/characters.mjs';
import {createCombat} from '../src/combat.mjs';
import {handle} from '../src/app.mjs';
const origin='http://127.0.0.1:8787',now=1700000000000;
const seed=(db,id,account,level=32,classId='assassin')=>{db.prepare('INSERT INTO characters(id,account_id,name,class_id,level,health,mana,gold,xp) VALUES (?,?,?,?,?,100,25,100,10)').run(id,account,'Hero_'+id.slice(0,8),classId,level);return db.prepare('SELECT * FROM characters WHERE id=?').get(id);};
function account(db,id,token){db.prepare('INSERT INTO accounts(id) VALUES (?)').run(id);db.prepare('INSERT INTO credentials(account_id,username,salt,password_hash) VALUES (?,?,?,?)').run(id,id+'user','0'.repeat(32),'0'.repeat(128));db.prepare('INSERT INTO sessions(token_hash,account_id,expires_at) VALUES (?,?,?)').run(createHash('sha256').update(token).digest('hex'),id,now+60000);}
test('Respec refunds exactly the earned point budget, preserves base stats and other heroes, and rejects stale builds',()=>{
 const db=openDatabase(':memory:');try{db.exec("INSERT INTO accounts(id) VALUES ('a')");const hero=seed(db,randomUUID(),'a',32),other=seed(db,randomUUID(),'a',32);for(let rank=0;rank<3;rank++)assert.equal(allocateSkill(db,hero,'assassin_0_0',rank),null);for(let rank=0;rank<3;rank++)assert.equal(allocateSkill(db,hero,'assassin_0_1',rank),null);assert.equal(allocateSkill(db,other,'assassin_1_0',0),null);const before=skillSnapshot(db,hero);assert.equal(before.spent,6);assert.equal(resetSkills(db,hero,'[0,0,0,0,0,0]'),'skill_stale_build');assert.equal(resetSkills(db,hero,before.buildToken),null);const after=skillSnapshot(db,hero);assert.equal(after.available,6);assert.equal(after.spent,0);assert.deepEqual(after.bonuses,{});assert.equal(resetSkills(db,hero,after.buildToken),'skill_reset_empty');assert.equal(skillSnapshot(db,other).spent,1);assert.deepEqual(db.prepare('SELECT * FROM characters WHERE id=?').get(hero.id),hero);assert.equal(allocateSkill(db,hero,'assassin_0_1',0),'skill_prerequisite');}finally{db.close();}
});
test('Reset endpoint checks ownership, exact confirmation, stale allocations, active combat and replay safety',async()=>{
 const db=openDatabase(':memory:');try{const a='a'.repeat(64),b='b'.repeat(64);account(db,'alpha',a);account(db,'bravo',b);const hero=seed(db,randomUUID(),'alpha'),other=seed(db,randomUUID(),'bravo');const combat=createCombat(db,{clock:()=>now,rng:()=>0.5});const call=async(path,body,token=a,headers={})=>{const res=await handle(new Request(origin+path,{method:'POST',headers:{cookie:'ashen_session='+token,origin,'content-type':'application/json',...headers},body:JSON.stringify(body)}),{origin,combat,health:()=>true,assets:{}});return {status:res.status,data:await res.json()};};const initial=skillSnapshot(db,hero);assert.equal(allocateSkill(db,hero,'assassin_0_0',0),null);const before=skillSnapshot(db,hero),body={characterId:hero.id,expectedBuild:before.buildToken,confirmReset:true,requestId:randomUUID()};const reset=(p=body,t=a,h={})=>call('/api/combat/skill-reset',p,t,h);assert.equal((await reset(body,b)).status,404);assert.equal((await reset({...body,characterId:other.id})).status,404);assert.equal((await reset({...body,confirmReset:false})).status,400);assert.equal((await reset(body,a,{origin:'http://invalid.local'})).status,403);assert.equal((await reset({...body,expectedBuild:initial.buildToken})).data.error,'skill_stale_build');const result=await reset();assert.equal(result.status,200);assert.equal(result.data.skills.available,6);assert.deepEqual(await reset(),result);assert.equal(allocateSkill(db,hero,'assassin_1_0',0),null);assert.deepEqual(await reset(),result);assert.equal(skillSnapshot(db,hero).spent,1);const battle=await call('/api/combat/start',{characterId:hero.id,enemyId:'ash_wolf',requestId:randomUUID()});assert.equal(battle.status,201);assert.equal((await reset({...body,expectedBuild:skillSnapshot(db,hero).buildToken,requestId:randomUUID()})).data.error,'encounter_active');assert.equal(skillSnapshot(db,hero).spent,1);
 }finally{db.close();}
});
