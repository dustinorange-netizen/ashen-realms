import {createHash,randomUUID} from 'node:crypto';
import {openDatabase} from '../src/db.mjs';
import {createCombat} from '../src/combat.mjs';
import {savedCharacterView} from '../src/characters.mjs';
import {towerFloors,towerFloorRewards} from '../src/tower.mjs';
import {expandedAreas} from '../src/expanded-areas.mjs';
import {frontierRewards,frontierAreas} from '../src/frontier.mjs';
import {routeNodes} from '../src/route.mjs';
import {classAbility,offensiveAbility,advancedAbility} from '../src/progression.mjs';
import {skillSnapshot,allocateSkill} from '../src/skills.mjs';
import {advancedClassFor} from '../src/ascension.mjs';
const now=1700000000000,origin='http://127.0.0.1:8787',token='a'.repeat(64),rnd=randomUUID;
const summaries=[];
for(const floor of [1,5])for(const promoted of [false,true])for(const level of [65,75])for(const cls of ['assassin','warrior','mage','ranger','necromancer','paladin']){
 let wins=0;let remaining=[];let losses=[];let casts=0;
 for(let trial=1;trial<=2;trial++){
 const db=openDatabase(':memory:');let seed=trial*1931;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 try{db.exec("INSERT INTO accounts(id) VALUES ('a');");db.prepare('INSERT INTO credentials(account_id,username,salt,password_hash) VALUES (?,?,?,?)').run('a','auser','0'.repeat(32),'0'.repeat(128));db.prepare('INSERT INTO sessions(token_hash,account_id,expires_at) VALUES (?,?,?)').run(createHash('sha256').update(token).digest('hex'),'a',now+60000);
 db.prepare('INSERT INTO characters(id,account_id,name,class_id,level,health,mana) VALUES(?,?,?,?,?,?,?)').run('11111111-1111-4111-8111-111111111111','a','Hero',cls,level,1,1);
 const victory=(id,route,area,floor)=>db.prepare(`INSERT INTO combat_encounters(id,start_request_id,character_id,enemy_id,enemy_name,enemy_level,enemy_health,enemy_max_health,enemy_attack,enemy_defense,enemy_evasion,xp_reward,gold_reward,status,route_node,area_id,tower_floor) VALUES(?,?,?,?,?,1,0,10,1,1,0,0,0,'victory',?,?,?)`).run(rnd(),rnd(),'11111111-1111-4111-8111-111111111111',id,id,route,area,floor);
 for(const n of routeNodes)victory(n.enemyId,n.id,null,null);for(const a of expandedAreas)for(const e of a.enemies)victory(e.id,null,a.id,null);for(const a of frontierAreas.slice(0,3))for(const e of a.enemies)victory(e.id,null,a.id,null);for(const e of frontierAreas[3].enemies.slice(0,floor-1))victory(e.id,null,frontierAreas[3].id,null);
 const gears=[towerFloorRewards[35],frontierRewards.ironfrost_colossus,towerFloorRewards[40],frontierRewards.rimeclad_giant,frontierRewards.winter_crown,towerFloorRewards[38]];
 for(const g of gears){const b={...g.bonuses};const main={weapon:'weaponPower',helmet:'vitality',armor:'defense',boots:'dexterity',ring:'dexterity',necklace:'intelligence'}[g.slot];b[main]=(b[main]??0)+5;const minor={weapon:'strength',helmet:'intelligence',armor:'vitality',boots:'vitality',ring:'vitality',necklace:'vitality'}[g.slot];b[minor]=(b[minor]??0)+1;const id=rnd();db.prepare('INSERT INTO character_items(id,character_id,item_id,item_name,slot,rarity,source,bonuses_json,enhancement_level,gem_id) VALUES(?,?,?,?,?,?,?,?,?,?)').run(id,'11111111-1111-4111-8111-111111111111',g.itemId,g.name,g.slot,g.rarity,g.itemId.startsWith('tower')?'trial_tower':'quest',JSON.stringify(b),5,null);db.prepare('INSERT INTO character_equipment(character_id,slot,item_instance_id) VALUES(?,?,?)').run('11111111-1111-4111-8111-111111111111',g.slot,id);}
 const hero=db.prepare('SELECT * FROM characters WHERE id=?').get('11111111-1111-4111-8111-111111111111');for(const [branch,node,count] of [[0,0,3],[1,0,3],[0,1,2],[1,1,1]])for(let r=0;r<count;r++){if(skillSnapshot(db,hero).available>0){const err=allocateSkill(db,hero,`${cls}_${branch}_${node}`,r);if(err)throw Error(err);}}
 if(promoted){db.prepare('INSERT INTO character_ascension_quests(character_id,base_class_id) VALUES (?,?)').run(hero.id,cls);db.prepare('INSERT INTO character_class_advancements(character_id) VALUES (?)').run(hero.id);}
 const stats=savedCharacterView(db,hero).stats;db.prepare('UPDATE characters SET health=?,mana=? WHERE id=?').run(stats.maxHealth,stats.maxMana,'11111111-1111-4111-8111-111111111111');db.exec("INSERT INTO character_consumables(character_id,potion_id,quantity) VALUES ('11111111-1111-4111-8111-111111111111','health',2),('11111111-1111-4111-8111-111111111111','mana',2)");
 const combat=createCombat(db,{clock:()=>now,rng,expandedEnabled:true});const call=async(path,body)=>{const res=await combat(new Request(origin+path,{method:'POST',headers:{cookie:'ashen_session='+token,origin,'content-type':'application/json'},body:JSON.stringify(body)}),path,(payload,status=200)=>new Response(JSON.stringify(payload),{status}));if(!res.ok)throw Error(await res.text());return res.json()};
 let result=await call('/api/combat/start',{characterId:'11111111-1111-4111-8111-111111111111',areaId:frontierAreas[3].id,enemyId:frontierAreas[3].enemies[floor-1].id,requestId:rnd()});const skill=skillSnapshot(db,hero),a=classAbility(cls,level,skill.effects),off=offensiveAbility(cls,level,skill);const exclusive=advancedAbility(cls,level,skill.effects,advancedClassFor(cls));let pots=0;
 for(let i=0;i<160&&result.encounter.status==='active';i++){const s=result.character.stats;let act={action:'attack'};if(s.health<=s.maxHealth*.55&&pots<2){act={action:'potion',potionId:'health'};pots++}else if(promoted&&s.mana>=exclusive.manaCost&&!(result.encounter.abilityCooldowns?.[exclusive.id]>0)){act={action:'ability',abilityId:exclusive.id};casts++;}else if(off.unlocked&&s.mana>=off.manaCost&&!(result.encounter.abilityCooldowns?.[off.id]>0))act={action:'ability',abilityId:off.id};else if(s.mana>=a.manaCost&&!(result.encounter.abilityCooldowns?.[a.id]>0))act={action:'ability',abilityId:a.id};else if(s.mana<a.manaCost&&s.health>s.maxHealth*.8&&pots<1){act={action:'potion',potionId:'mana'};pots++}result=await call('/api/combat/action',{characterId:'11111111-1111-4111-8111-111111111111',encounterId:result.encounter.id,expectedTurn:result.encounter.turn,requestId:rnd(),...act});}
 if(result.encounter.status==='victory'){wins++;remaining.push(result.character.stats.health)}else losses.push(result.encounter.enemy.health);
 }finally{db.close()}
 }
 summaries.push({floor,promoted,level,cls,wins,remaining,losses,casts});
}
console.log(JSON.stringify(summaries,null,2));
