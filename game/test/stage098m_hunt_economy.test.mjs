import test from 'node:test';
import assert from 'node:assert/strict';
import {scaledHuntEnemy,huntContracts,huntDifficulties} from '../src/hunts.mjs';
import {potionOffer} from '../src/consumables.mjs';
const offsets={normal:-5,hard:0,elite:5}, multipliers={normal:1,hard:1.1,elite:1.25};
function legacy(contract,hero,difficulty){const base=contract.enemy,level=Math.max(base.level,Math.min(100,Math.max(1,hero)+offsets[difficulty]));if(level===base.level)return {...base};const m=multipliers[difficulty];return {...base,level,health:Math.max(base.health,Math.round((80+.8*level*level)*m)),attack:Math.max(base.attack,Math.round((10+2.4*level)*m)),defense:Math.max(base.defense,Math.round(.85*level)),xp:Math.max(base.xp,Math.round((30+26*level)*m)),gold:Math.max(base.gold,Math.round((10+7*level)*m))};}
test('Hunt economy preserves starter rewards, all combat stats and tier ordering across levels 1–100',()=>{for(const c of huntContracts)for(let hero=1;hero<=100;hero++){let prev=null;for(const tier of huntDifficulties){const actual=scaledHuntEnemy(c,hero,tier),old=legacy(c,hero,tier);assert.deepEqual({...actual,xp:old.xp,gold:old.gold},old);assert.ok(actual.xp>=old.xp&&actual.gold>=old.gold);if(hero<=6||actual.level===c.enemy.level)assert.deepEqual(actual,old);if(prev){assert.ok(actual.xp>=prev.xp&&actual.gold>=prev.gold);}prev=actual;}}});
test('Every level 60–100 normal hunt victory funds two purchased HP potions and leaves upgrade gold',()=>{for(let level=60;level<=100;level++)for(const c of huntContracts){const e=scaledHuntEnemy(c,level,'normal'),hp=potionOffer({level},'health',{health:100,mana:100}).goldCost;assert.ok(e.gold-2*hp>=4*level);assert.ok(e.xp>=legacy(c,level,'normal').xp*2);}});
import {randomUUID,createHash} from 'node:crypto';
import {openDatabase} from '../src/db.mjs';
import {createCombat} from '../src/combat.mjs';
import {routeNodes} from '../src/route.mjs';
import {expandedAreas} from '../src/expanded-areas.mjs';
test('Authenticated scaled hunt snapshots settle XP and gold exactly once; fleeing grants neither',async()=>{const db=openDatabase(':memory:');try{
 const id=randomUUID(),token='a'.repeat(64),origin='http://127.0.0.1:8787',now=1700000000000;
 db.prepare('INSERT INTO accounts(id) VALUES(?)').run('a');db.prepare('INSERT INTO credentials(account_id,username,salt,password_hash) VALUES (?,?,?,?)').run('a','auser','0'.repeat(32),'0'.repeat(128));db.prepare('INSERT INTO sessions(token_hash,account_id,expires_at) VALUES (?,?,?)').run(createHash('sha256').update(token).digest('hex'),'a',now+60000);
 db.prepare("INSERT INTO characters(id,account_id,name,class_id,level,health,mana,xp,gold) VALUES (?,'a','HuntHero','warrior',95,100,44,0,100)").run(id);
 const record=(enemy,area,route)=>db.prepare("INSERT INTO combat_encounters(id,start_request_id,character_id,enemy_id,enemy_name,enemy_level,enemy_health,enemy_max_health,enemy_attack,enemy_defense,enemy_evasion,xp_reward,gold_reward,status,area_id,route_node) VALUES(?,?,?,?,?,1,0,10,1,1,0,0,0,'victory',?,?)").run(randomUUID(),randomUUID(),id,enemy,enemy,area,route);
 for(const n of routeNodes)record(n.enemyId,null,n.id);for(const a of expandedAreas)for(const e of a.enemies)record(e.id,a.id,null);
 const combat=createCombat(db,{clock:()=>now,expandedEnabled:true,rng:()=>0});
 const call=async(path,body)=>{const res=await combat(new Request(origin+path,{method:body?'POST':'GET',headers:{cookie:'ashen_session='+token,...(body?{origin,'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})}),path.split('?')[0],(payload,status=200)=>new Response(JSON.stringify(payload),{status}));return {status:res.status,out:await res.json()};};
 const start=()=>call('/api/combat/start',{characterId:id,huntId:huntContracts[0].id,huntDifficulty:'normal',requestId:randomUUID()});
 const current=()=>db.prepare('SELECT xp,gold FROM characters WHERE id=?').get(id);
 let r=await start();assert.equal(r.status,201,JSON.stringify(r.out));let enc=r.out.encounter;
 const e=scaledHuntEnemy(huntContracts[0],95);assert.equal(enc.xpReward,e.xp);assert.equal(enc.goldReward,e.gold);
 // Fixture shortens combat to isolate settlement; not a difficulty simulation.
 db.prepare('UPDATE combat_encounters SET enemy_health=1,enemy_evasion=0 WHERE id=?').run(enc.id);
 const body={characterId:id,encounterId:enc.id,expectedTurn:enc.turn,action:'attack',requestId:randomUUID()};
 r=await call('/api/combat/action',body);assert.equal(r.status,200,JSON.stringify(r.out));assert.equal(r.out.encounter.status,'victory');assert.equal(r.out.reward.xp,e.xp);assert.equal(r.out.reward.gold,e.gold);assert.deepEqual({...current()},{xp:e.xp,gold:100+e.gold});assert.deepEqual(await call('/api/combat/action',body),r);assert.deepEqual({...current()},{xp:e.xp,gold:100+e.gold});
 r=await start();assert.equal(r.status,201);enc=r.out.encounter;const before=current();r=await call('/api/combat/action',{characterId:id,encounterId:enc.id,expectedTurn:enc.turn,action:'flee',requestId:randomUUID()});assert.equal(r.out.encounter.status,'fled');assert.deepEqual(current(),before);
 }finally{db.close();}});
