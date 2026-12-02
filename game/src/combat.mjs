import { createHash, randomInt, randomUUID } from 'node:crypto';
import { authenticatedAccount } from './auth.mjs';
import { characterView } from './characters.mjs';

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

const abilityDefinitions = Object.freeze({
  warrior:{id:'shieldbreaker',name:'Shieldbreaker',description:'A crushing strike that overwhelms armor.',manaCost:8},
  mage:{id:'arcane_bolt',name:'Arcane Bolt',description:'A focused burst of elemental force.',manaCost:12},
  ranger:{id:'piercing_shot',name:'Piercing Shot',description:'A precise shot that finds a gap in the guard.',manaCost:8},
  assassin:{id:'shadow_strike',name:'Shadow Strike',description:'A swift ambush with an increased critical chance.',manaCost:10},
  necromancer:{id:'soul_drain',name:'Soul Drain',description:'Dark magic that damages the foe and restores health.',manaCost:12},
  paladin:{id:'radiant_smite',name:'Radiant Smite',description:'A holy blow that also restores a little health.',manaCost:10}
});
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const sha=value=>createHash('sha256').update(value).digest('hex');
const uuidPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function maxima(row) {
  const view=characterView(row);
  return {health:view.stats.maxHealth,mana:view.stats.maxMana,stats:view.stats};
}
function encounterView(row) {
  if(!row)return null;
  let lastEvents=[];
  try { const parsed=JSON.parse(row.last_events); if(Array.isArray(parsed))lastEvents=parsed.filter(x=>typeof x==='string').slice(0,8); } catch {}
  return {
    id:row.id,characterId:row.character_id,status:row.status,turn:row.turn,
    enemy:{id:row.enemy_id,name:row.enemy_name,level:row.enemy_level,health:row.enemy_health,maxHealth:row.enemy_max_health},
    xpReward:row.xp_reward,goldReward:row.gold_reward,lastEvents,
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

export function createCombat(db,{clock=Date.now,rng=randomSource}={}) {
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

  function grantVictory(character,enemy) {
    const oldMax=maxima(character);
    let level=character.level,xp=character.xp+enemy.xp,gold=character.gold+enemy.gold;
    const levelUps=[];
    while(level<100&&xp>=100*level){xp-=100*level;level++;levelUps.push(level);}
    if(level>=100)xp=0;
    const updated={...character,level,xp,gold};
    const newMax=maxima(updated);
    const health=Math.min(newMax.health,character.health+(newMax.health-oldMax.health));
    const mana=Math.min(newMax.mana,character.mana+(newMax.mana-oldMax.mana));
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
      return json({
        character:characterView(character),
        enemies:publicEnemies,
        ability:abilityDefinitions[character.class_id],
        encounter:encounterView(encounter)
      });
    }

    if(!['/api/combat/start','/api/combat/action','/api/combat/recover'].includes(path))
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

    if(path==='/api/combat/start') {
      if(!exactKeys(body,['characterId','enemyId','requestId'])||
        typeof body.characterId!=='string'||!uuidPattern.test(body.characterId)||
        typeof body.enemyId!=='string'||!Object.hasOwn(enemies,body.enemyId)||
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
        const enemy=enemies[body.enemyId],id=randomUUID();
        db.prepare(`INSERT INTO combat_encounters
          (id,start_request_id,character_id,enemy_id,enemy_name,enemy_level,enemy_health,enemy_max_health,
           enemy_attack,enemy_defense,enemy_evasion,xp_reward,gold_reward)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
          id,body.requestId,character.id,enemy.id,enemy.name,enemy.level,enemy.health,enemy.health,
          enemy.attack,enemy.defense,enemy.evasion,enemy.xp,enemy.gold
        );
        const row=db.prepare('SELECT * FROM combat_encounters WHERE id=?').get(id);
        const payload={ok:true,encounter:encounterView(row),character:characterView(character),
          events:[`You enter the Ashen Wilds. ${enemy.name} blocks your path.`]};
        return finish(json,account,body,201,payload);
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
        const max=maxima(character);
        const health=Math.max(1,Math.ceil(max.health*0.5));
        const mana=Math.ceil(max.mana*0.5);
        db.prepare('UPDATE characters SET health=?,mana=? WHERE id=?').run(health,mana,character.id);
        const updated=getOwnedCharacter(character.id,account);
        const payload={ok:true,character:characterView(updated),events:['You recover at the Ashen Camp. Your health and mana are partially restored.']};
        return finish(json,account,body,200,payload);
      }catch(error){rollback();throw error;}
    }

    const actionKeys=['characterId','encounterId','expectedTurn','action','requestId'];
    const abilityKeys=[...actionKeys,'abilityId'];
    if(!body||typeof body!=='object'||Array.isArray(body)||
      !(exactKeys(body,actionKeys)||exactKeys(body,abilityKeys))||
      typeof body.characterId!=='string'||!uuidPattern.test(body.characterId)||
      typeof body.encounterId!=='string'||!uuidPattern.test(body.encounterId)||
      !Number.isSafeInteger(body.expectedTurn)||body.expectedTurn<0||
      !['attack','ability','flee'].includes(body.action)||
      typeof body.requestId!=='string'||!uuidPattern.test(body.requestId)||
      (body.action==='ability' ? !exactKeys(body,abilityKeys)||typeof body.abilityId!=='string' : !exactKeys(body,actionKeys)))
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
      const stats=characterView(character).stats;
      const events=[];
      let enemyHealth=encounter.enemy_health,health=character.health,mana=character.mana,status='active';
      let reward=null,levelUps=[];
      if(body.action==='attack') {
        const hitChance=clamp(0.94-encounter.enemy_evasion+stats.dexterity*0.002,0.68,0.98);
        if(rng()<hitChance) {
          const critical=rng()<(0.05+stats.dexterity*0.003);
          let damage=Math.max(1,Math.floor(stats.strength*1.25+stats.dexterity*0.2+randomWhole(rng,0,4))-encounter.enemy_defense);
          if(critical)damage=Math.floor(damage*1.75);
          enemyHealth=Math.max(0,enemyHealth-damage);
          events.push(critical?`Critical hit! You deal ${damage} damage.`:`You strike for ${damage} damage.`);
        } else events.push('Your attack misses.');
      } else if(body.action==='ability') {
        const ability=abilityDefinitions[character.class_id];
        if(!ability||body.abilityId!==ability.id){rollback();return jsonError(json,'invalid_ability',400);}
        if(mana<ability.manaCost){rollback();return jsonError(json,'insufficient_mana',409);}
        mana-=ability.manaCost;
        let power=0,critBonus=0;
        switch(character.class_id) {
          case 'warrior': power=stats.strength*1.75+4; break;
          case 'mage': power=stats.intelligence*1.9+5; break;
          case 'ranger': power=stats.dexterity*1.65+5; break;
          case 'assassin': power=stats.dexterity*1.35+stats.strength*0.6+5;critBonus=0.12;break;
          case 'necromancer': power=stats.intelligence*1.55+5;break;
          case 'paladin': power=stats.strength*0.8+stats.intelligence*1.1+5;break;
        }
        const hitChance=clamp(0.98-encounter.enemy_evasion,0.78,0.99);
        if(rng()<hitChance) {
          const critical=rng()<(0.05+stats.dexterity*0.003+critBonus);
          let damage=Math.max(1,Math.floor(power+randomWhole(rng,0,4))-encounter.enemy_defense);
          if(critical)damage=Math.floor(damage*1.75);
          enemyHealth=Math.max(0,enemyHealth-damage);
          events.push(`${ability.name}${critical?' critical hit':''} deals ${damage} damage.`);
          if(character.class_id==='necromancer') {
            const healing=Math.min(maxima(character).health-health,Math.max(1,Math.floor(damage*0.3)));
            health+=healing;if(healing)events.push(`Soul Drain restores ${healing} health.`);
          }
          if(character.class_id==='paladin') {
            const healing=Math.min(maxima(character).health-health,Math.max(1,Math.floor(maxima(character).health*0.05)));
            health+=healing;if(healing)events.push(`Radiant light restores ${healing} health.`);
          }
        } else events.push(`${ability.name} misses.`);
      } else {
        const fleeChance=clamp(0.55+stats.dexterity*0.012,0.55,0.90);
        if(rng()<fleeChance) {
          status='fled';events.push('You escape from the encounter.');
        } else events.push('You fail to escape!');
      }

      if(enemyHealth<=0) {
        status='victory';
        const enemy={xp:encounter.xp_reward,gold:encounter.gold_reward};
        const grant=grantVictory({...character,health,mana},enemy);
        health=grant.character.health;mana=grant.character.mana;levelUps=grant.levelUps;
        reward={xp:enemy.xp,gold:enemy.gold,levelsGained:levelUps};
        events.push(`Victory! You earn ${enemy.xp} XP and ${enemy.gold} gold.`);
        for(const level of levelUps)events.push(`Level up! You are now level ${level}.`);
      } else if(status==='active'&&health>0) {
        const enemyHitChance=clamp(0.88-stats.dexterity*0.003,0.70,0.90);
        if(rng()<enemyHitChance) {
          const damage=Math.max(1,encounter.enemy_attack+randomWhole(rng,0,3)-Math.floor(stats.vitality*0.12));
          health=Math.max(0,health-damage);
          events.push(`${encounter.enemy_name} hits you for ${damage} damage.`);
          if(health===0){status='defeat';events.push('You have been defeated. Recover at the Ashen Camp before fighting again.');}
        } else events.push(`${encounter.enemy_name} misses.`);
      }

      if(status!=='victory')db.prepare('UPDATE characters SET health=?,mana=? WHERE id=?').run(health,mana,character.id);
      db.prepare(`UPDATE combat_encounters SET enemy_health=?,status=?,turn=turn+1,last_events=?,
        updated_at=CURRENT_TIMESTAMP,completed_at=CASE WHEN ?='active' THEN NULL ELSE CURRENT_TIMESTAMP END
        WHERE id=?`).run(enemyHealth,status,JSON.stringify(events),status,encounter.id);
      // Bound receipt growth while retaining a one-week retry window.
      db.prepare("DELETE FROM combat_request_receipts WHERE created_at < datetime('now','-7 days')").run();
      const updatedCharacter=getOwnedCharacter(character.id,account);
      const updatedEncounter=db.prepare('SELECT * FROM combat_encounters WHERE id=?').get(encounter.id);
      const payload={ok:true,encounter:encounterView(updatedEncounter),character:characterView(updatedCharacter),events,
        ...(reward?{reward}:{})};
      return finish(json,account,body,200,payload);
    }catch(error){rollback();throw error;}
  };
}
