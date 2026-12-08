import {skillSnapshot,allocateSkill,resetSkills} from './skills.mjs';
import {gemTypes,grantLooseGems} from './gems.mjs';
import {dailyMailSnapshot,claimDailyMail} from './mail.mjs';
import {recordVictoryMilestone,milestoneHistory,recordAdvancementMilestone} from './milestones.mjs';
import {classAbility,secondaryAbility,offensiveAbility,advancedAbility} from './progression.mjs';
import {journalSnapshot,equippedCompanionForCharacter,recordCompanionVictory} from './journal.mjs';
import {createFairPlay} from './fair-play.mjs';
import {vaultAreaId,vaultTiers,vaultSnapshot,settleVaultVictory} from './vault.mjs';
import {guardian,guardianPhase,ascensionRelic,earnedAdvancement} from './ascension.mjs';
import {frontierAreas,grantFrontierReward} from './frontier.mjs';
import {demonTrialVictoryReward,demonReplayGold} from './demon-trials.mjs';
import { createHash, randomInt, randomUUID } from 'node:crypto';
import { authenticatedAccount } from './auth.mjs';
import { savedCharacterView } from './characters.mjs';
import { createRoute, routeNodes } from './route.mjs';
import { expandedAreas, createExpandedAreas } from './expanded-areas.mjs';
import { equipmentSnapshot } from './equipment.mjs';
import { towerFloors, towerSnapshot, grantTowerFloorReward, hasTowerVictory } from './tower.mjs';
import { huntContracts, huntSnapshot, scaledHuntEnemy, huntDifficulties } from './hunts.mjs';

import { potionTypes, potionLimit, potionStockLimit, potionOffer, potionQuantity, potionUsed, potionSnapshot } from './consumables.mjs';

const enemyDefinitions = [
  {id:'ash_wolf',name:'Ash Wolf',description:'A lean predator prowling the blackened treeline.',level:1,health:44,attack:8,defense:1,evasion:0.08,xp:34,gold:11},
  {id:'mire_slime',name:'Mire Slime',description:'A slow, corrosive creature from the drowned marsh.',level:1,health:55,attack:6,defense:2,evasion:0.02,xp:30,gold:10},
  {id:'hollow_bandit',name:'Hollow Bandit',description:'A desperate raider wearing scavenged iron.',level:2,health:70,attack:10,defense:3,evasion:0.07,xp:52,gold:19},
  {id:'thorn_stalker',name:'Thorn Stalker',description:'A swift hunter tangled in briars and bone.',level:2,health:64,attack:12,defense:2,evasion:0.16,xp:58,gold:23},
  {id:'grave_warden',name:'Grave Warden',description:'An ancient sentinel guarding a forgotten barrow.',level:3,health:104,attack:14,defense:5,evasion:0.04,xp:96,gold:41}
];
const enemies = Object.freeze(Object.fromEntries(enemyDefinitions.map(e=>[e.id,Object.freeze(e)])));
const publicEnemies = Object.freeze(enemyDefinitions.map(e=>Object.freeze({
  id:e.id,name:e.name,description:e.description,level:e.level,
  maxHealth:e.health,xpReward:e.xp,goldReward:e.gold
})));

const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
// One server-owned formula for the action roll and the displayed chance.
export function skillHitChance(dexterity,evasion,effects={},tactical={}) {
  return clamp(clamp(0.98-evasion,0.78,0.99)+Math.min(0.12,Math.max(0,dexterity)*0.0012)+((effects.accuracy??0)+(tactical.accuracyBonus??0))/100,0.78,0.99);
}
function encounterHitChances(row,db){
  if(row.status!=='active')return undefined;
  const hero=db.prepare('SELECT * FROM characters WHERE id=?').get(row.character_id);
  const stats=savedCharacterView(db,hero).stats,skills=skillSnapshot(db,hero);
  const abilities=[classAbility(hero.class_id,hero.level,skills.effects),secondaryAbility(hero.class_id,hero.level,skills),offensiveAbility(hero.class_id,hero.level,skills),advancedAbility(hero.class_id,hero.level,skills.effects,earnedAdvancement(db,hero))].filter(Boolean);
  return Object.fromEntries([['attack',Math.min(.99,clamp(.94-row.enemy_evasion+stats.dexterity*.002,.68,.98)+(skills.effects.accuracy??0)/100)],...abilities.map(a=>[a.id,skillHitChance(stats.dexterity,row.enemy_evasion,skills.effects,a.tactical)])]);
}
const sha=value=>createHash('sha256').update(value).digest('hex');
const uuidPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function maxima(row,db) {
  const view=savedCharacterView(db,row);
  return {health:view.stats.maxHealth,mana:view.stats.maxMana,stats:view.stats};
}
// Charge for the resource actually restored, with a discount that fades by level 60.
export function campRecoveryGold(level,amount,chunk,resource) {
  if(amount<=0)return 0;
  const hero=Math.max(1,level??1),discount=0.5+0.5*clamp((hero-20)/40,0,1);
  const fullPrice=resource==='health'?40+hero*12:35+hero*10;
  return Math.max(1,Math.ceil(fullPrice*discount*Math.min(1,amount/chunk)));
}
function restorationOptions(row,db) {
  const max=maxima(row,db);
  const missingHealth=Math.max(0,max.health-row.health);
  const missingMana=Math.max(0,max.mana-row.mana);
  const healthAmount=Math.min(missingHealth,Math.ceil(max.health*0.35));
  const manaAmount=Math.min(missingMana,Math.ceil(max.mana*0.35));
  const level=Math.max(1,row.level??1);
  return {
    health:{amount:healthAmount,goldCost:campRecoveryGold(level,healthAmount,Math.ceil(max.health*0.35),'health')},
    mana:{amount:manaAmount,goldCost:campRecoveryGold(level,manaAmount,Math.ceil(max.mana*0.35),'mana')}
  };
}
function encounterView(row,db) {
  if(!row)return null;
  let lastEvents=[];
  try { const parsed=JSON.parse(row.last_events); if(Array.isArray(parsed))lastEvents=parsed.filter(x=>typeof x==='string').slice(0,8); } catch {}
  const abilityCooldowns=row.status==='active'?Object.fromEntries(db.prepare('SELECT ability_id,ready_turn FROM encounter_ability_cooldowns WHERE encounter_id=? AND ready_turn>?').all(row.id,row.turn).map(r=>[r.ability_id,r.ready_turn-row.turn])):{};
  return {
    ...(row.enemy_id===guardian.id&&row.area_id==='class_advancement'&&row.status==='active'?{bossPhase:guardianPhase(row.enemy_health,row.enemy_max_health,row.turn)}:{}),
    abilityCooldowns,
    ...(row.status==='active'?{hitChances:encounterHitChances(row,db)}:{}),
    id:row.id,characterId:row.character_id,status:row.status,turn:row.turn,routeNode:row.route_node??null,areaId:row.area_id??null,towerFloor:row.tower_floor??null,huntId:row.hunt_id??null,
    enemy:{id:row.enemy_id,name:row.enemy_name,level:row.enemy_level,health:row.enemy_health,maxHealth:row.enemy_max_health},
    xpReward:row.status==='active'&&row.tower_floor&&hasTowerVictory(db,row.character_id,row.tower_floor)?0:row.xp_reward,goldReward:row.gold_reward,lastEvents,
    startedAt:row.started_at,completedAt:row.completed_at
  };
}
function randomSource() { return randomInt(0,1_000_000)/1_000_000; }
function randomWhole(rng,min,max) { return min+Math.floor(rng()*(max-min+1)); }
function stablePayload(body) {
  return JSON.stringify(Object.fromEntries(Object.keys(body).sort().map(k=>[k,body[k]])));
}
function exactKeys(body,keys) {
  return body && typeof body==='object' && !Array.isArray(body) &&
    Object.keys(body).length===keys.length && keys.every(k=>Object.hasOwn(body,k));
}

export function createCombat(db,{clock=Date.now,rng=randomSource,expandedEnabled=false,fairPlay=false,fairPlayOptions={}}={}) {
  const guard=fairPlay?createFairPlay(db,{clock,...fairPlayOptions}):null;
  const viewCharacter=row=>savedCharacterView(db,row);
  const routeView=createRoute(db);
  const expandedView=createExpandedAreas(db,routeView,expandedEnabled);
  const towerView=(characterId,expanded,encounter=null)=>towerSnapshot(db,characterId,expanded,encounter);
  const readCharacter=db.prepare('SELECT id,name,class_id,level,xp,gold,health,mana FROM characters WHERE id=? AND account_id=?');
  const readEncounter=db.prepare(`SELECT e.* FROM combat_encounters e
    JOIN characters c ON c.id=e.character_id WHERE e.id=? AND e.character_id=? AND c.account_id=?`);
  const readActive=db.prepare("SELECT * FROM combat_encounters WHERE character_id=? AND status='active'");
  const readLatest=db.prepare('SELECT * FROM combat_encounters WHERE character_id=? ORDER BY started_at DESC,id DESC LIMIT 1');
  const saveReceipt=db.prepare(`INSERT INTO combat_request_receipts
    (request_id,account_id,payload_hash,status_code,response_json) VALUES (?,?,?,?,?)`);
  const findReceipt=db.prepare('SELECT account_id,payload_hash,status_code,response_json FROM combat_request_receipts WHERE request_id=?');

  const jsonError=(json,error,status,extra)=>json({error},status,extra);
  const begin=()=>db.exec('BEGIN IMMEDIATE');
  const rollback=()=>{try{db.exec('ROLLBACK');}catch{}};
  const finish=(json,account,body,status,payload)=>{
    const responseText=JSON.stringify(payload);
    saveReceipt.run(body.requestId,account.id,sha(stablePayload(body)),status,responseText);
    db.exec('COMMIT');
    return json(payload,status);
  };
  const prior=(json,account,body)=>{
    const row=findReceipt.get(body.requestId);
    if(!row)return null;
    if(row.account_id!==account.id||row.payload_hash!==sha(stablePayload(body)))return jsonError(json,'request_id_conflict',409);
    return json(JSON.parse(row.response_json),row.status_code);
  };
  const getOwnedCharacter=(id,account)=>readCharacter.get(id,account.id);

  function grantVictory(character,enemy,bonuses={}) {
    let level=character.level,xp=character.xp+enemy.xp,gold=character.gold+enemy.gold;
    const levelUps=[];
    while(level<100&&xp>=100*level){xp-=100*level;level++;levelUps.push(level);}
    if(level>=100)xp=0;
    const updated={...character,level,xp,gold};
    const newMax=maxima(updated,db);
    const health=levelUps.length?newMax.health:Math.min(newMax.health,character.health+(bonuses.health??0));
    const mana=levelUps.length?newMax.mana:Math.min(newMax.mana,character.mana+(bonuses.mana??0));
    db.prepare('UPDATE characters SET level=?,xp=?,gold=?,health=?,mana=? WHERE id=?')
      .run(level,xp,gold,health,mana,character.id);
    return {character:{...updated,health,mana},levelUps};
  }

  return async function combat(request,path,json) {
    const url=new URL(request.url);
    if(path==='/api/combat') {
      if(request.method!=='GET')return jsonError(json,'method_not_allowed',405,{Allow:'GET'});
      const account=authenticatedAccount(db,request,clock);
      if(!account)return jsonError(json,'not_authenticated',401);
      const characterId=url.searchParams.get('characterId')??'';
      if(!uuidPattern.test(characterId))return jsonError(json,'invalid_character',400);
      const character=getOwnedCharacter(characterId,account);
      if(!character)return jsonError(json,'not_found',404);
      const encounter=readActive.get(characterId)??readLatest.get(characterId);
      const options=restorationOptions(character,db);
      const available=encounter?.status!=='active';
      const expanded=expandedView(characterId,encounter);
      const skills=skillSnapshot(db,character);
      return json({
        fairPlay:guard?.view(account.id)??null,
        journal:journalSnapshot(db,character,clock()),
        skills,
        milestones:milestoneHistory(db,character.id),
        mail:dailyMailSnapshot(db,character.id,clock()),
        character:viewCharacter(character),
        equipment:equipmentSnapshot(db,character.id),
        potions:potionSnapshot(db,character,maxima(character,db),encounter),
        enemies:publicEnemies,
        hunts:huntSnapshot(expanded,encounter,character.level),
        ability:classAbility(character.class_id,character.level,skills.effects),
        secondaryAbility:secondaryAbility(character.class_id,character.level,skills),
        offensiveAbility:offensiveAbility(character.class_id,character.level,skills),
        advancedAbility:advancedAbility(character.class_id,character.level,skills.effects,earnedAdvancement(db,character)),
        encounter:encounterView(encounter,db),
        route:routeView(characterId,encounter),
        expanded,
        tower:towerView(characterId,expanded,encounter),
        vault:vaultSnapshot(db,characterId,clock(),expandedEnabled&&routeView(characterId,null).completed===routeNodes.length,encounter),
        restore:{
          available,
          health:{...options.health,canAfford:character.gold>=options.health.goldCost},
          mana:{...options.mana,canAfford:character.gold>=options.mana.goldCost}
        }
      });
    }

    if(!['/api/combat/start','/api/combat/action','/api/combat/recover','/api/combat/restore','/api/combat/potion-buy','/api/combat/activity-check','/api/combat/quest-claim','/api/combat/title-select','/api/combat/relic-select','/api/combat/companion-select','/api/combat/skill-rank','/api/combat/skill-reset','/api/combat/ascension-accept','/api/combat/ascension-complete','/api/combat/mail-claim'].includes(path))
      return jsonError(json,'not_found',404);
    if(request.method!=='POST')return jsonError(json,'method_not_allowed',405,{Allow:'POST'});
    if(request.headers.get('origin')!==new URL(request.url).origin)return jsonError(json,'invalid_origin',403);
    if(request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')
      return jsonError(json,'invalid_content_type',415);
    const raw=await request.text();
    if(Buffer.byteLength(raw)>2048)return jsonError(json,'body_too_large',413);
    let body;try{body=JSON.parse(raw);}catch{return jsonError(json,'invalid_json',400);}
    const current=authenticatedAccount(db,request,clock);
    if(!current)return jsonError(json,'not_authenticated',401);
    if(typeof body?.characterId==='string'&&uuidPattern.test(body.characterId)&&!getOwnedCharacter(body.characterId,current))return jsonError(json,'not_found',404);

    if(path==='/api/combat/ascension-complete'){
      if(!exactKeys(body,['characterId','requestId','relicId','confirm'])||!['characterId','requestId'].every(k=>typeof body[k]==='string'&&uuidPattern.test(body[k]))||typeof body.relicId!=='string'||body.confirm!==true)return jsonError(json,'invalid_input',400);
      begin();try{
        const hero=getOwnedCharacter(body.characterId,current);if(!hero){rollback();return jsonError(json,'not_found',404);}
        const duplicate=prior(json,current,body);if(duplicate){rollback();return duplicate;}
        if(readActive.get(hero.id)){rollback();return jsonError(json,'encounter_active',409);}
        const quest=expandedView(hero.id,null).beyond.route.find(n=>n.id==='class_advancement').quest;
        if(quest.advancement){rollback();return jsonError(json,'ascension_already_completed',409);}
        if(!expandedEnabled||!quest.advancementAvailable||quest.relic.id!==body.relicId){rollback();return jsonError(json,'ascension_locked',409);}
        // The unique promotion record consumes the victory-derived relic entitlement atomically.
        const advancedAt=new Date(clock()).toISOString();
        db.prepare('INSERT INTO character_class_advancements(character_id,advanced_at) VALUES (?,?)').run(hero.id,advancedAt);
        const milestone=recordAdvancementMilestone(db,hero,advancedAt);
        const updated=expandedView(hero.id,null).beyond.route.find(n=>n.id==='class_advancement').quest;
        return finish(json,current,body,200,{ok:true,character:viewCharacter(hero),ascension:updated,milestone});
      }catch(error){rollback();throw error;}
    }
    if(path==='/api/combat/ascension-accept'){
      if(!exactKeys(body,['characterId','requestId'])||!['characterId','requestId'].every(k=>typeof body[k]==='string'&&uuidPattern.test(body[k])))return jsonError(json,'invalid_input',400);
      begin();try{
        const hero=getOwnedCharacter(body.characterId,current);if(!hero){rollback();return jsonError(json,'not_found',404);}
        const duplicate=prior(json,current,body);if(duplicate){rollback();return duplicate;}
        if(readActive.get(hero.id)){rollback();return jsonError(json,'encounter_active',409);}
        const quest=expandedView(hero.id,null).beyond.route.find(n=>n.id==='class_advancement').quest;
        if(!expandedEnabled||!quest.midpointMet||!quest.levelMet){rollback();return jsonError(json,'ascension_locked',409);}
        if(quest.accepted){rollback();return jsonError(json,'ascension_already_accepted',409);}
        db.prepare('INSERT INTO character_ascension_quests(character_id,base_class_id) VALUES (?,?)').run(hero.id,hero.class_id);
        const updated=expandedView(hero.id,null).beyond.route.find(n=>n.id==='class_advancement').quest;
        return finish(json,current,body,200,{ok:true,character:viewCharacter(hero),ascension:updated});
      }catch(error){rollback();throw error;}
    }

    if(path==='/api/combat/skill-reset'){
      if(!exactKeys(body,['characterId','expectedBuild','confirmReset','requestId'])||!['characterId','requestId'].every(k=>typeof body[k]==='string'&&uuidPattern.test(body[k]))||typeof body.expectedBuild!=='string'||body.expectedBuild.length>64||body.confirmReset!==true)return jsonError(json,'invalid_input',400);
      begin();try{
        const hero=getOwnedCharacter(body.characterId,current);if(!hero){rollback();return jsonError(json,'not_found',404);}
        const duplicate=prior(json,current,body);if(duplicate){rollback();return duplicate;}
        if(readActive.get(hero.id)){rollback();return jsonError(json,'encounter_active',409);}
        const error=resetSkills(db,hero,body.expectedBuild);
        if(error){rollback();return jsonError(json,error,409);}
        return finish(json,current,body,200,{ok:true,character:viewCharacter(hero),skills:skillSnapshot(db,hero)});
      }catch(error){rollback();throw error;}
    }

    if(path==='/api/combat/skill-rank'){
      if(!exactKeys(body,['characterId','skillId','expectedRank','requestId'])||!['characterId','requestId'].every(k=>typeof body[k]==='string'&&uuidPattern.test(body[k]))||typeof body.skillId!=='string'||!Number.isInteger(body.expectedRank)||body.expectedRank<0||body.expectedRank>5)return jsonError(json,'invalid_input',400);
      begin();try{
        const hero=getOwnedCharacter(body.characterId,current);if(!hero){rollback();return jsonError(json,'not_found',404);}
        const duplicate=prior(json,current,body);if(duplicate){rollback();return duplicate;}
        if(readActive.get(hero.id)){rollback();return jsonError(json,'encounter_active',409);}
        const error=allocateSkill(db,hero,body.skillId,body.expectedRank);
        if(error){rollback();return jsonError(json,error,error==='invalid_skill'?400:409);}
        return finish(json,current,body,200,{ok:true,character:viewCharacter(hero),skills:skillSnapshot(db,hero)});
      }catch(error){rollback();throw error;}
    }

    if(['/api/combat/quest-claim','/api/combat/title-select','/api/combat/relic-select','/api/combat/companion-select'].includes(path)){
      const claim=path==='/api/combat/quest-claim',relic=path==='/api/combat/relic-select';
      const companion=path==='/api/combat/companion-select';
      const selectionKey=companion?'companionId':relic?'relicId':'titleId';
      if(!exactKeys(body,claim?['characterId','questId','day','requestId']:['characterId',selectionKey,'requestId'])||typeof body.characterId!=='string'||!uuidPattern.test(body.characterId)||typeof body.requestId!=='string'||!uuidPattern.test(body.requestId)||(claim?(typeof body.questId!=='string'||typeof body.day!=='string'):(body[selectionKey]!==null&&typeof body[selectionKey]!=='string')))return jsonError(json,'invalid_input',400);
      begin();try{
        const hero=getOwnedCharacter(body.characterId,current);if(!hero){rollback();return jsonError(json,'not_found',404);}
        const duplicate=prior(json,current,body);if(duplicate){rollback();return duplicate;}
        if(readActive.get(hero.id)){rollback();return jsonError(json,'encounter_active',409);}
        const journal=journalSnapshot(db,hero,clock());
        let questReward=null;
        if(claim){
          const weekly=body.questId.startsWith('weekly_');
          const quest=(weekly?journal.weeklyQuests:journal.quests).find(q=>q.id===body.questId);
          if(body.day!==(weekly?journal.weekStart:journal.day)){rollback();return jsonError(json,weekly?'quest_week_changed':'quest_day_changed',409);}
          if(!quest||quest.claimed||quest.progress<quest.target){rollback();return jsonError(json,'quest_unavailable',409);}
          if(quest.bonus){
            if(potionTypes.some(id=>potionQuantity(db,hero.id,id)+quest.potions>potionStockLimit)){rollback();return jsonError(json,'potion_stock_limit',409);}
            const eligible=quest.gemStars?gemTypes.filter(g=>(db.prepare('SELECT quantity FROM character_gems WHERE character_id=? AND gem_id=? AND stars=?').get(hero.id,g.id,quest.gemStars)?.quantity??0)<1000000):[];
            if(quest.gemStars&&!eligible.length){rollback();return jsonError(json,'gem_stock_limit',409);}
            for(const id of potionTypes)db.prepare('INSERT INTO character_consumables(character_id,potion_id,quantity) VALUES (?,?,?) ON CONFLICT(character_id,potion_id) DO UPDATE SET quantity=quantity+excluded.quantity').run(hero.id,id,quest.potions);
            const gem=quest.gemStars?eligible[randomInt(eligible.length)]:null;
            if(gem)grantLooseGems(db,hero.id,gem.id,quest.gemStars);
            questReward={gold:quest.gold,potions:quest.potions,gem:gem?{gemId:gem.id,name:gem.name,stars:quest.gemStars,quantity:1}:null};
          }
          if(weekly)db.prepare('INSERT INTO weekly_quest_claims(character_id,week_start,quest_id) VALUES (?,?,?)').run(hero.id,journal.weekStart,quest.id);
          else db.prepare('INSERT INTO daily_quest_claims(character_id,day,quest_id) VALUES (?,?,?)').run(hero.id,journal.day,quest.id);
          db.prepare('UPDATE characters SET gold=gold+? WHERE id=?').run(quest.gold,hero.id);
        }else if(companion){
          if(body.companionId!==null&&!journal.companions.some(item=>item.id===body.companionId&&item.unlocked)){rollback();return jsonError(json,'companion_locked',409);}
          if(body.companionId===null)db.prepare('DELETE FROM character_companions WHERE character_id=?').run(hero.id);
          else db.prepare('INSERT INTO character_companions(character_id,companion_id) VALUES (?,?) ON CONFLICT(character_id) DO UPDATE SET companion_id=excluded.companion_id').run(hero.id,body.companionId);
        }else if(relic){
          if(body.relicId!==null&&!journal.relics.some(item=>item.id===body.relicId&&item.unlocked)){rollback();return jsonError(json,'relic_locked',409);}
          if(body.relicId===null)db.prepare('DELETE FROM character_relics WHERE character_id=?').run(hero.id);
          else db.prepare('INSERT INTO character_relics(character_id,relic_id) VALUES (?,?) ON CONFLICT(character_id) DO UPDATE SET relic_id=excluded.relic_id').run(hero.id,body.relicId);
        }else{
          if(body.titleId!==null&&!journal.achievements.some(a=>a.id===body.titleId&&a.unlocked)){rollback();return jsonError(json,'title_locked',409);}
          if(body.titleId===null)db.prepare('DELETE FROM character_titles WHERE character_id=?').run(hero.id);
          else db.prepare('INSERT INTO character_titles(character_id,title_id) VALUES (?,?) ON CONFLICT(character_id) DO UPDATE SET title_id=excluded.title_id').run(hero.id,body.titleId);
        }
        const updated=getOwnedCharacter(hero.id,current);
        return finish(json,current,body,200,{ok:true,character:viewCharacter(updated),journal:journalSnapshot(db,updated,clock()),...(questReward?{questReward}:{})});
      }catch(error){rollback();throw error;}
    }

    if(path==='/api/combat/activity-check'){
      if(!guard)return jsonError(json,'activity_not_required',409);
      if(!exactKeys(body,['characterId','challengeId','choiceId','requestId'])||!['characterId','challengeId','choiceId','requestId'].every(k=>typeof body[k]==='string'&&uuidPattern.test(body[k])))return jsonError(json,'invalid_input',400);
      begin();try{
        const duplicate=prior(json,current,body);if(duplicate){rollback();return duplicate;}
        if(!getOwnedCharacter(body.characterId,current)){rollback();return jsonError(json,'not_found',404);}
        const error=guard.verify(current.id,body.challengeId,body.choiceId);
        if(error){db.exec('COMMIT');return jsonError(json,error,error==='invalid_input'?400:409);}
        return finish(json,current,body,200,{ok:true,fairPlay:guard.view(current.id)});
      }catch(error){rollback();throw error;}
    }

    if(path==='/api/combat/mail-claim'){
      if(!exactKeys(body,['characterId','requestId','day'])||!['characterId','requestId'].every(k=>typeof body[k]==='string'&&uuidPattern.test(body[k]))||typeof body.day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(body.day))return jsonError(json,'invalid_input',400);
      begin();try{
        const hero=getOwnedCharacter(body.characterId,current);if(!hero){rollback();return jsonError(json,'not_found',404);}
        const duplicate=prior(json,current,body);if(duplicate){rollback();return duplicate;}
        if(readActive.get(hero.id)){rollback();return jsonError(json,'encounter_active',409);}
        const now=clock(),error=claimDailyMail(db,hero.id,body.day,now);if(error){rollback();return jsonError(json,error,409);}
        return finish(json,current,body,200,{ok:true,mail:dailyMailSnapshot(db,hero.id,now),potions:potionSnapshot(db,hero,maxima(hero,db),null),events:['Daily mail claimed: 1 Health Potion and 1 Mana Potion.']});
      }catch(error){rollback();throw error;}
    }
    if(path==='/api/combat/potion-buy'){
      if(!exactKeys(body,['characterId','potionId','quantity','requestId'])||typeof body.characterId!=='string'||!uuidPattern.test(body.characterId)||!potionTypes.includes(body.potionId)||![1,5].includes(body.quantity)||typeof body.requestId!=='string'||!uuidPattern.test(body.requestId))return jsonError(json,'invalid_input',400);
      begin();
      try{
        const duplicate=prior(json,current,body);if(duplicate){rollback();return duplicate;}
        const character=getOwnedCharacter(body.characterId,current);if(!character){rollback();return jsonError(json,'not_found',404);}
        if(readActive.get(character.id)){rollback();return jsonError(json,'encounter_active',409);}
        const owned=potionQuantity(db,character.id,body.potionId);
        if(owned+body.quantity>potionStockLimit){rollback();return jsonError(json,'potion_stock_limit',409);}
        const offer=potionOffer(character,body.potionId,maxima(character,db)),cost=offer.goldCost*body.quantity;
        if(character.gold<cost){rollback();return jsonError(json,'insufficient_gold',409);}
        db.prepare('UPDATE characters SET gold=gold-? WHERE id=?').run(cost,character.id);
        db.prepare(`INSERT INTO character_consumables(character_id,potion_id,quantity) VALUES (?,?,?) ON CONFLICT(character_id,potion_id) DO UPDATE SET quantity=quantity+excluded.quantity`).run(character.id,body.potionId,body.quantity);
        const updated=getOwnedCharacter(character.id,current);
        return finish(json,current,body,200,{ok:true,character:viewCharacter(updated),goldSpent:cost,potions:potionSnapshot(db,updated,maxima(updated,db),null),events:[`Purchased ${body.quantity} ${offer.name}${body.quantity===1?'':'s'} for ${cost} Gold.`]});
      }catch(error){rollback();throw error;}
    }

    if(path==='/api/combat/start') {
      const story=exactKeys(body,['characterId','routeNode','requestId']);
      const area=exactKeys(body,['characterId','areaId','enemyId','requestId']);
      const tower=exactKeys(body,['characterId','towerFloor','requestId']);
      const hunt=exactKeys(body,['characterId','huntId','requestId'])||exactKeys(body,['characterId','huntId','huntDifficulty','requestId'])&&huntDifficulties.includes(body.huntDifficulty);
      const ascension=area&&body.areaId==='class_advancement';
      const vault=area&&body.areaId===vaultAreaId;
      const zone=vault?{id:vaultAreaId,name:'the Gemstone Vault',enemies:vaultTiers}:ascension?{id:'class_advancement',name:'the Cavern of Ascension',enemies:[guardian]}:area?[...expandedAreas,...frontierAreas].find(a=>a.id===body.areaId):null;
      const towerFloor=tower?towerFloors.find(f=>f.floor===body.towerFloor):null;
      const huntContract=hunt?huntContracts.find(contract=>contract.id===body.huntId):null;
      if(!(story||area||tower||hunt||exactKeys(body,['characterId','enemyId','requestId']))||
        typeof body.characterId!=='string'||!uuidPattern.test(body.characterId)||
        (story ? !Number.isInteger(body.routeNode)||!routeNodes.some(n=>n.id===body.routeNode) :
          area ? !zone||!zone.enemies.some(e=>e.id===body.enemyId) :
          tower ? !Number.isInteger(body.towerFloor)||!towerFloor :
          hunt ? !huntContract :
          typeof body.enemyId!=='string'||!Object.hasOwn(enemies,body.enemyId))||
        typeof body.requestId!=='string'||!uuidPattern.test(body.requestId))
        return jsonError(json,'invalid_input',400);
      const account=authenticatedAccount(db,request,clock);
      if(!account||account.id!==current.id)return jsonError(json,'not_authenticated',401);
      begin();
      try {
        const duplicate=prior(json,account,body);if(duplicate){db.exec('ROLLBACK');return duplicate;}
        const character=getOwnedCharacter(body.characterId,account);
        if(!character){rollback();return jsonError(json,'not_found',404);}
        const expiredStart=db.prepare('SELECT 1 FROM combat_encounters WHERE start_request_id=?').get(body.requestId);
        if(expiredStart){rollback();return jsonError(json,'request_expired',409);}
        if(character.health<=0){rollback();return jsonError(json,'recovery_required',409);}
        const active=readActive.get(character.id);
        if(active){rollback();return jsonError(json,'encounter_active',409);}
        const routeNode=story?routeNodes.find(n=>n.id===body.routeNode):null;
        if(story&&!['available','cleared'].includes(routeView(character.id,null).nodes.find(n=>n.id===routeNode.id).status)){
          rollback();return jsonError(json,'route_locked',409);
        }
        const expanded=expandedView(character.id,null);
        if(area){
          if(!expandedEnabled){rollback();return jsonError(json,'area_content_pending',409);}
          if(vault){
            const state=vaultSnapshot(db,character.id,clock(),routeView(character.id,null).completed===routeNodes.length);
            if(!state.eligible){rollback();return jsonError(json,'vault_locked',409);}
            if(state.claimed){rollback();return jsonError(json,'vault_daily_claimed',409);}
          }else if(ascension){
            const quest=expanded.beyond.route.find(n=>n.id==='class_advancement').quest;
            if(!quest.bossAvailable){rollback();return jsonError(json,quest.bossDefeated?'ascension_already_defeated':'ascension_locked',409);}
          }else{
            const candidate=[...expanded.areas,...expanded.beyond.areas].find(a=>a.id===zone.id).enemies.find(e=>e.id===body.enemyId);
            if(!['available','cleared'].includes(candidate.status)){rollback();return jsonError(json,'area_locked',409);}
          }
        }
        if(hunt){
          if(!expandedEnabled){rollback();return jsonError(json,'area_content_pending',409);}
          const contractArea=expanded.areas.find(a=>a.id===huntContract.areaId);
          if(!contractArea||contractArea.status==='locked'){rollback();return jsonError(json,'hunt_locked',409);}
        }
        if(tower){
          const progress=towerView(character.id,expanded,null);
          const candidate=progress.floors.find(f=>f.floor===body.towerFloor);
          if(!progress.eligible){rollback();return jsonError(json,'tower_locked',409);}
          if(!candidate||!['available','cleared'].includes(candidate.status)){rollback();return jsonError(json,'tower_floor_locked',409);}
        }
        const enemy=area?zone.enemies.find(e=>e.id===body.enemyId):hunt?scaledHuntEnemy(huntContract,character.level,body.huntDifficulty??'normal'):tower?towerFloor:enemies[routeNode?.enemyId??body.enemyId],id=randomUUID();
        if(guard){
          if(guard.cooldown(account.id)>0){rollback();return jsonError(json,'combat_cooldown',429);}
          const repeat=hunt||(!story&&!area&&!tower)||Boolean(db.prepare(`SELECT 1 FROM combat_encounters WHERE character_id=? AND status='victory' AND enemy_id=? AND route_node IS ? AND area_id IS ? AND tower_floor IS ? AND hunt_id IS NULL LIMIT 1`).get(character.id,enemy.id,routeNode?.id??null,zone?.id??null,tower?body.towerFloor:null));
          if(repeat&&!guard.repeat(account.id)){db.exec('COMMIT');return jsonError(json,'activity_required',409);}
          guard.stamp(account.id);
        }
        // Legacy saves may contain MP above the new curve. Never spend the excess.
        const cappedMana=viewCharacter(character).stats.mana;
        if(character.mana!==cappedMana){db.prepare('UPDATE characters SET mana=? WHERE id=?').run(cappedMana,character.id);character.mana=cappedMana;}
        const trialStart=zone?.id==='demon_trials'?demonTrialVictoryReward(db,character.id,{area_id:zone.id,enemy_id:enemy.id,status:'active',hunt_id:null}):null;
        db.prepare(`INSERT INTO combat_encounters
          (id,start_request_id,character_id,enemy_id,enemy_name,enemy_level,enemy_health,enemy_max_health,
           enemy_attack,enemy_defense,enemy_evasion,xp_reward,gold_reward,route_node,area_id,tower_floor,hunt_id)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
          id,body.requestId,character.id,enemy.id,enemy.name,enemy.level,enemy.health,enemy.health,
          enemy.attack,enemy.defense,enemy.evasion,(tower&&hasTowerVictory(db,character.id,body.towerFloor))||trialStart?.replay?0:enemy.xp,trialStart?.replay?demonReplayGold[enemy.id]:enemy.gold,routeNode?.id??null,zone?.id??null,
          tower?body.towerFloor:null,hunt?huntContract.id:null
        );
        const row=db.prepare('SELECT * FROM combat_encounters WHERE id=?').get(id);
        const destination=hunt?`the Hunt Contract · ${huntContract.title}`:tower?`the Trial Tower · Floor ${body.towerFloor}`:zone?.name??routeNode?.title??'the Ashen Wilds';
        const payload={ok:true,encounter:encounterView(row,db),character:viewCharacter(character),
          events:[`You enter ${destination}. ${enemy.name} blocks your path.`]};
        return finish(json,account,body,201,payload);
      }catch(error){rollback();throw error;}
    }

    if(path==='/api/combat/restore') {
      if(!exactKeys(body,['characterId','resource','requestId'])||
        typeof body.characterId!=='string'||!uuidPattern.test(body.characterId)||
        !['health','mana'].includes(body.resource)||
        typeof body.requestId!=='string'||!uuidPattern.test(body.requestId))
        return jsonError(json,'invalid_input',400);
      const account=authenticatedAccount(db,request,clock);
      if(!account||account.id!==current.id)return jsonError(json,'not_authenticated',401);
      begin();
      try {
        const duplicate=prior(json,account,body);if(duplicate){db.exec('ROLLBACK');return duplicate;}
        const character=getOwnedCharacter(body.characterId,account);
        if(!character){rollback();return jsonError(json,'not_found',404);}
        if(readActive.get(character.id)){rollback();return jsonError(json,'encounter_active',409);}
        const option=restorationOptions(character,db)[body.resource];
        if(option.amount<=0){rollback();return jsonError(json,'restore_not_needed',409);}
        if(character.gold<option.goldCost){rollback();return json({error:'insufficient_gold',requiredGold:option.goldCost,currentGold:character.gold},409);}
        const column=body.resource;
        db.prepare(`UPDATE characters SET ${column}=${column}+?,gold=gold-? WHERE id=?`)
          .run(option.amount,option.goldCost,character.id);
        const updated=getOwnedCharacter(character.id,account);
        const payload={ok:true,character:viewCharacter(updated),goldSpent:option.goldCost,
          restored:{resource:body.resource,amount:option.amount},
          events:[`The Ashen Camp restores ${option.amount} ${body.resource} for ${option.goldCost} gold.`]};
        return finish(json,account,body,200,payload);
      }catch(error){rollback();throw error;}
    }

    if(path==='/api/combat/recover') {
      if(!exactKeys(body,['characterId','requestId'])||
        typeof body.characterId!=='string'||!uuidPattern.test(body.characterId)||
        typeof body.requestId!=='string'||!uuidPattern.test(body.requestId))
        return jsonError(json,'invalid_input',400);
      const account=authenticatedAccount(db,request,clock);
      if(!account||account.id!==current.id)return jsonError(json,'not_authenticated',401);
      begin();
      try {
        const duplicate=prior(json,account,body);if(duplicate){db.exec('ROLLBACK');return duplicate;}
        const character=getOwnedCharacter(body.characterId,account);
        if(!character){rollback();return jsonError(json,'not_found',404);}
        if(character.health>0){rollback();return jsonError(json,'recovery_not_needed',409);}
        const max=maxima(character,db);
        const health=Math.max(1,Math.ceil(max.health*0.5));
        const mana=Math.ceil(max.mana*0.5);
        db.prepare('UPDATE characters SET health=?,mana=? WHERE id=?').run(health,mana,character.id);
        const updated=getOwnedCharacter(character.id,account);
        const payload={ok:true,character:viewCharacter(updated),events:['You recover at the Ashen Camp. Your health and mana are partially restored.']};
        return finish(json,account,body,200,payload);
      }catch(error){rollback();throw error;}
    }

    const actionKeys=['characterId','encounterId','expectedTurn','action','requestId'];
    const abilityKeys=[...actionKeys,'abilityId'];
    const potionKeys=[...actionKeys,'potionId'];
    if(!body||typeof body!=='object'||Array.isArray(body)||
      !(exactKeys(body,actionKeys)||exactKeys(body,abilityKeys)||exactKeys(body,potionKeys))||
      typeof body.characterId!=='string'||!uuidPattern.test(body.characterId)||
      typeof body.encounterId!=='string'||!uuidPattern.test(body.encounterId)||
      !Number.isSafeInteger(body.expectedTurn)||body.expectedTurn<0||
      !['attack','ability','flee','potion'].includes(body.action)||
      typeof body.requestId!=='string'||!uuidPattern.test(body.requestId)||
      (body.action==='ability' ? !exactKeys(body,abilityKeys)||typeof body.abilityId!=='string' : body.action==='potion' ? !exactKeys(body,potionKeys)||!potionTypes.includes(body.potionId) : !exactKeys(body,actionKeys)))
      return jsonError(json,'invalid_input',400);
    const account=authenticatedAccount(db,request,clock);
    if(!account||account.id!==current.id)return jsonError(json,'not_authenticated',401);
    begin();
    try {
      const duplicate=prior(json,account,body);if(duplicate){db.exec('ROLLBACK');return duplicate;}
      const encounter=readEncounter.get(body.encounterId,body.characterId,account.id);
      if(!encounter){rollback();return jsonError(json,'not_found',404);}
      if(encounter.status!=='active'){rollback();return jsonError(json,'encounter_finished',409);}
      if(encounter.turn!==body.expectedTurn){rollback();return jsonError(json,'stale_turn',409);}
      const character=getOwnedCharacter(body.characterId,account);
      if(!character){rollback();return jsonError(json,'not_found',404);}
      if(guard&&body.action!=='flee'&&guard.cooldown(account.id)>0){rollback();return jsonError(json,'combat_cooldown',429);}
      const stats=viewCharacter(character).stats;
      const skills=skillSnapshot(db,character),effects=skills.effects;
      const enemyDefense=Math.max(0,encounter.enemy_defense-(effects.armorPenetration??0));
      const accuracy=base=>Math.min(0.99,base+(effects.accuracy??0)/100);
      const critChance=base=>effects.criticalChance?Math.min(0.95,base+effects.criticalChance/100):base;
      const events=[];
      let enemyHealth=encounter.enemy_health,health=stats.health,mana=stats.mana,status='active';
      const boss=encounter.area_id==='class_advancement'&&encounter.enemy_id===guardian.id;
      const phase=boss?guardianPhase(encounter.enemy_health,encounter.enemy_max_health,encounter.turn):null;
      let ascensionReward=null,vaultReward=null;
      let tacticalGuard=0,tacticalMiss=0;
      let reward=null,levelUps=[],towerReward=null,frontierReward=null,previousAchievements=null;
      if(body.action==='attack') {
        const hitChance=clamp(0.94-encounter.enemy_evasion+stats.dexterity*0.002,0.68,0.98);
        if(rng()<accuracy(hitChance)) {
          const critical=rng()<critChance(0.05+stats.dexterity*0.003);
          let damage=Math.max(1,Math.floor(stats.strength*1.25+stats.dexterity*0.2+(stats.weaponPower??0)+randomWhole(rng,0,4))-enemyDefense);
          if(critical)damage=Math.floor(damage*1.75);
          enemyHealth=Math.max(0,enemyHealth-damage);
          events.push(critical?`Critical hit! You deal ${damage} damage.`:`You strike for ${damage} damage.`);
        } else events.push('Your attack misses.');
      } else if(body.action==='ability') {
        const primary=classAbility(character.class_id,character.level,effects);
        const alternate=secondaryAbility(character.class_id,character.level,skills);
        const offensive=offensiveAbility(character.class_id,character.level,skills);
        const ascendant=advancedAbility(character.class_id,character.level,effects,earnedAdvancement(db,character));
        const ability=[primary,alternate,offensive,ascendant].find(candidate=>candidate&&candidate.id===body.abilityId);
        const isAlternate=ability!==primary;
        if(!ability){rollback();return jsonError(json,'invalid_ability',400);}
        if(isAlternate&&!ability.unlocked){rollback();return jsonError(json,ability.reason,409);}
        if(mana<ability.manaCost){rollback();return jsonError(json,'insufficient_mana',409);}
        const readyTurn=db.prepare('SELECT ready_turn FROM encounter_ability_cooldowns WHERE encounter_id=? AND ability_id=?').get(encounter.id,ability.id)?.ready_turn??0;
        if(readyTurn>encounter.turn){rollback();return json({error:'ability_cooldown',remainingTurns:readyTurn-encounter.turn},409);}
        db.prepare('INSERT INTO encounter_ability_cooldowns(encounter_id,ability_id,ready_turn) VALUES (?,?,?) ON CONFLICT(encounter_id,ability_id) DO UPDATE SET ready_turn=excluded.ready_turn').run(encounter.id,ability.id,encounter.turn+1+ability.cooldownTurns);
        mana-=ability.manaCost;
        let power=0,critBonus=0;
        switch(character.class_id) {
          case 'warrior': power=stats.strength*1.75+4; break;
          case 'mage': power=stats.intelligence*1.9+5; break;
          case 'ranger': power=stats.dexterity*1.65+5; break;
          case 'assassin': power=stats.dexterity*1.35+stats.strength*0.6+5;critBonus=isAlternate?0:0.12;break;
          case 'necromancer': power=stats.intelligence*1.55+5;break;
          case 'paladin': power=stats.strength*0.8+stats.intelligence*1.1+5;break;
        }
        const hitChance=skillHitChance(stats.dexterity,encounter.enemy_evasion,effects,ability.tactical);
        if(rng()<hitChance) {
          const baseCrit=0.05+stats.dexterity*0.003+critBonus;
          const criticalChance=ability.tactical?.criticalBonus?Math.min(0.95,critChance(baseCrit+ability.tactical.criticalBonus/100)):critChance(baseCrit);
          const critical=rng()<criticalChance;
          let damage=Math.max(1,Math.floor(power*(isAlternate?ability.powerMultiplier:1+ability.powerBonusPercent/100)+(stats.weaponPower??0)+randomWhole(rng,0,4))-Math.max(0,enemyDefense-(ability.tactical?.penetration??0)));
          if(critical)damage=Math.floor(damage*1.75);
          const actualDamage=Math.min(enemyHealth,damage);
          enemyHealth=Math.max(0,enemyHealth-damage);
          events.push(`${ability.name}${critical?' critical hit':''} deals ${damage} damage.`);
          if(isAlternate){
            tacticalGuard=ability.tactical.guard??0;tacticalMiss=ability.tactical.enemyMiss??0;
            if(enemyHealth>0&&tacticalGuard)events.push('Your guard absorbs half of the immediate counterattack.');
            if(enemyHealth>0&&tacticalMiss)events.push('The foe is disrupted; its immediate counterattack is less accurate.');
          }
          if(ability===ascendant){
            const max=maxima(character,db),t=ability.tactical;
            const healing=Math.min(Math.max(0,max.health-health),Math.floor(actualDamage*(t.lifeSteal??0)/100)+Math.floor(max.health*(t.healMax??0)/100));
            const refund=Math.min(Math.max(0,max.mana-mana),Math.floor(ability.manaCost*(t.manaRefund??0)/100));
            if(healing){health+=healing;events.push(`Ascendant power restores ${healing} health.`);}
            if(refund){mana+=refund;events.push(`Ascendant power restores ${refund} mana.`);}
          }
          if(!isAlternate&&character.class_id==='necromancer') {
            const healing=Math.min(maxima(character,db).health-health,Math.max(1,Math.floor(damage*0.3))+Math.floor(actualDamage*(effects.drainBonus??0)/100));
            health+=healing;if(healing)events.push(`Soul Drain restores ${healing} health.`);
          }
          if(!isAlternate&&character.class_id==='paladin') {
            const healing=Math.min(maxima(character,db).health-health,Math.max(1,Math.floor(maxima(character,db).health*(5+(effects.smiteHeal??0))/100)));
            health+=healing;if(healing)events.push(`Radiant light restores ${healing} health.`);
          }
        } else events.push(`${ability.name} misses.`);
      } else if(body.action==='potion') {
        if(potionUsed(db,encounter.id)>=potionLimit){rollback();return jsonError(json,'potion_battle_limit',409);}
        if(potionQuantity(db,character.id,body.potionId)<=0){rollback();return jsonError(json,'potion_empty',409);}
        const max=maxima(character,db),offer=potionOffer(character,body.potionId,max);
        const amount=Math.min(offer.restoreAmount,Math.max(0,max[body.potionId]-(body.potionId==='health'?health:mana)));
        if(amount<=0){rollback();return jsonError(json,'restore_not_needed',409);}
        db.prepare('UPDATE character_consumables SET quantity=quantity-1 WHERE character_id=? AND potion_id=?').run(character.id,body.potionId);
        db.prepare('INSERT INTO encounter_potion_usage(encounter_id,used) VALUES (?,1) ON CONFLICT(encounter_id) DO UPDATE SET used=used+1').run(encounter.id);
        if(body.potionId==='health')health+=amount;else mana+=amount;
        events.push(`You drink a ${offer.name} and restore ${amount} ${body.potionId}.`);
      } else {
        const fleeChance=clamp(0.55+stats.dexterity*0.012,0.55,0.90);
        if(rng()<fleeChance) {
          status='fled';events.push('You escape from the encounter.');
        } else events.push('You fail to escape!');
      }

      if(enemyHealth<=0) {
        status='victory';
        previousAchievements=journalSnapshot(db,character,clock()).achievements;
        // Check again inside the victory transaction, including encounters begun before this patch.
        const replay=encounter.tower_floor!=null&&hasTowerVictory(db,character.id,encounter.tower_floor);
        const companion=equippedCompanionForCharacter(db,character);
        const companionGold=encounter.hunt_id?(companion?.bonuses.huntGold??0):0;
        if(encounter.area_id===vaultAreaId){vaultReward=settleVaultVictory(db,character.id,encounter,clock(),rng);for(const g of vaultReward.gems)events.push(`Vault reward: ${g.quantity} × ${g.stars}★ ${g.name}.`);}
        const noVaultReward=vaultReward&&!vaultReward.claimed;
        const trialReward=demonTrialVictoryReward(db,character.id,encounter);
        if(trialReward)events.push(`Demon Trials reward: ${trialReward.quantity} Demon Shards.`);
        const enemy={xp:replay||noVaultReward||trialReward?.replay?0:encounter.xp_reward,gold:noVaultReward?0:trialReward?.replay?demonReplayGold[encounter.enemy_id]:encounter.gold_reward+companionGold};
        if(replay)db.prepare('UPDATE combat_encounters SET xp_reward=0 WHERE id=?').run(encounter.id);
        if(trialReward?.replay)db.prepare('UPDATE combat_encounters SET xp_reward=0,gold_reward=? WHERE id=?').run(enemy.gold,encounter.id);
        const grant=grantVictory({...character,health,mana},enemy,companion?.bonuses);
        const restoredHealth=grant.levelUps.length?0:grant.character.health-health;
        const restoredMana=grant.levelUps.length?0:grant.character.mana-mana;
        if(companionGold)events.push(`${companion.name} finds ${companionGold} extra Gold.`);
        if(companion?.bonuses.health&&restoredHealth>0)events.push(`${companion.name} restores ${restoredHealth} Health.`);
        if(companion?.bonuses.mana&&restoredMana>0)events.push(`${companion.name} restores ${restoredMana} Mana.`);
        health=grant.character.health;mana=grant.character.mana;levelUps=grant.levelUps;
        reward={xp:enemy.xp,gold:enemy.gold,levelsGained:levelUps};
        if(encounter.tower_floor){
          towerReward=grantTowerFloorReward(db,character.id,encounter.tower_floor);
          if(towerReward)events.push(`Tower cache secured: ${towerReward.name} (${towerReward.rarity}). Visit Ashen Camp to equip it.`);
        }
        if(boss){
          const accepted=db.prepare('SELECT base_class_id FROM character_ascension_quests WHERE character_id=?').get(character.id);
          if(!accepted||accepted.base_class_id!==character.class_id)throw new Error('Invalid ascension victory provenance');
          ascensionReward=ascensionRelic(accepted.base_class_id);events.push(`Class-change relic secured: ${ascensionReward.name}.`);
        }
        if(encounter.area_id){frontierReward=grantFrontierReward(db,character.id,encounter.area_id,encounter.enemy_id);if(frontierReward)events.push(`Frontier cache secured: ${frontierReward.name} (${frontierReward.rarity}).`);}
        events.push(trialReward?.replay?`Victory! Demon Shards secured. You earn ${enemy.gold} gold. First-clear XP already claimed.`:replay?`Victory! You earn ${enemy.gold} gold. First-clear XP already claimed.`:`Victory! You earn ${enemy.xp} XP and ${enemy.gold} gold.`);
        for(const level of levelUps)events.push(`Level up! You are now level ${level}.`);
        if(levelUps.length)events.push("Health and Mana fully restored.");
        const newBondRank=enemy.xp>0?recordCompanionVictory(db,character.id,companion):null;
        if(newBondRank)events.push(`${companion.name} reached Bond Rank ${['','I','II','III'][newBondRank]}.`);
      } else if(status==='active'&&health>0) {
        const enemyHitChance=clamp(0.88-stats.dexterity*0.003,0.70,0.90);
        if(rng()<Math.max(0,enemyHitChance-((effects.dodge??0)+tacticalMiss)/100)) {
          const rawDamage=Math.max(1,Math.ceil(encounter.enemy_attack*(phase?.attackMultiplier??1))+randomWhole(rng,0,3)-Math.floor(stats.vitality*0.12)-(stats.defense??0));
          const damage=Math.max(1,Math.ceil(rawDamage*(100-(effects.damageReduction??0))/100*(tacticalGuard?0.5:1)));
          health=Math.max(0,health-damage);
          if(phase?.heavy)events.push(`${phase.attackName}!`);
          events.push(`${encounter.enemy_name} hits you for ${damage} damage.`);
          if(health===0){status='defeat';events.push('You have been defeated. Recover at the Ashen Camp before fighting again.');}
        } else events.push(`${encounter.enemy_name} misses.`);
      }

      if(boss&&status==='active'){
        const next=guardianPhase(enemyHealth,encounter.enemy_max_health,encounter.turn+1);
        if(next.rank!==phase.rank)events.push(`Phase ${next.rank}: ${next.name}.`);
        if(next.heavy)events.push(`Warning: ${next.attackName} on the next counterattack.`);
      }
      if(status!=='victory')db.prepare('UPDATE characters SET health=?,mana=? WHERE id=?').run(health,mana,character.id);
      db.prepare(`UPDATE combat_encounters SET enemy_health=?,status=?,turn=turn+1,last_events=?,
        updated_at=CURRENT_TIMESTAMP,completed_at=CASE WHEN ?='active' THEN NULL ELSE CURRENT_TIMESTAMP END
        WHERE id=?`).run(enemyHealth,status,JSON.stringify(events),status,encounter.id);
      if(status!=='active')db.prepare('DELETE FROM encounter_ability_cooldowns WHERE encounter_id=?').run(encounter.id);
      else db.prepare('DELETE FROM encounter_ability_cooldowns WHERE encounter_id=? AND ready_turn<=?').run(encounter.id,encounter.turn+1);
      guard?.stamp(account.id);
      // Bound receipt growth while retaining a one-week retry window.
      db.prepare("DELETE FROM combat_request_receipts WHERE created_at < datetime('now','-7 days')").run();
      const updatedCharacter=getOwnedCharacter(character.id,account);
      const updatedEncounter=db.prepare('SELECT * FROM combat_encounters WHERE id=?').get(encounter.id);
      const after=viewCharacter(updatedCharacter);
      const milestone=status==='victory'?recordVictoryMilestone(db,{before:{...character,id:character.id,classId:character.class_id,stats},after,previousAchievements,encounterId:encounter.id,towerReward,frontierReward,now:clock()}):null;
      const payload={ok:true,encounter:encounterView(updatedEncounter,db),character:after,events,
        ...(milestone?{milestone}:{}),
        ...(vaultReward?{vaultReward}:{}),...(ascensionReward?{ascensionReward}:{}),...(reward?{reward}:{}),...(towerReward?{towerReward}:{}),...(frontierReward?{frontierReward}:{})};
      return finish(json,account,body,200,payload);
    }catch(error){rollback();throw error;}
  };
}
