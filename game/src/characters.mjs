import {earnedAdvancement} from './ascension.mjs';
import {skillSnapshot} from './skills.mjs';
import {maximumMana} from './progression.mjs';
import { equippedTitleForCharacter, equippedRelicForCharacter } from './journal.mjs';
import { randomUUID } from 'node:crypto';
import { authenticatedAccount } from './auth.mjs';
import { equipmentBonusesForCharacter } from './equipment.mjs';
// Provisional balance; all attributes derive from server-owned class and level.
const definitions = [
  ['warrior','Warrior','Frontline fighter with heavy armor.',10,5,3,9],
  ['mage','Mage','Elemental spellcaster with a deep mana pool.',3,5,12,5],
  ['ranger','Ranger','Precision ranged fighter.',5,11,4,7],
  ['assassin','Assassin','Agile melee specialist.',6,12,3,6],
  ['necromancer','Necromancer','Dark magic and future summons.',3,4,11,7],
  ['paladin','Paladin','Defensive holy warrior.',8,4,7,9]
];
const classes = Object.freeze(Object.fromEntries(definitions.map(([id,name,description,strength,dexterity,intelligence,vitality])=>[id,Object.freeze({id,name,description,strength,dexterity,intelligence,vitality})])));
const maxCharacters=3;
export function characterView(row, bonuses={}, title=null, skillBonuses={}, relic=null, advancement=null) {
  const c=classes[row.class_id], growth=(row.level-1)*2;
  const advancementBonuses=advancement?.bonuses??{};
  const baseStrength=c.strength+growth+(advancementBonuses.strength??0),baseDexterity=c.dexterity+growth+(advancementBonuses.dexterity??0),
    baseIntelligence=c.intelligence+growth+(advancementBonuses.intelligence??0),baseVitality=c.vitality+growth+(advancementBonuses.vitality??0);
  const relicBonuses=relic?.bonuses??{},titleBonuses=title?.bonuses??{},weaponPower=(bonuses.weaponPower??0)+(titleBonuses.weaponPower??0)+(skillBonuses.weaponPower??0)+(relicBonuses.weaponPower??0),defense=(bonuses.defense??0)+(titleBonuses.defense??0)+(skillBonuses.defense??0)+(relicBonuses.defense??0);
  const strength=baseStrength+(bonuses.strength??0)+(titleBonuses.strength??0)+(skillBonuses.strength??0),dexterity=baseDexterity+(bonuses.dexterity??0)+(titleBonuses.dexterity??0)+(skillBonuses.dexterity??0),
    intelligence=baseIntelligence+(bonuses.intelligence??0),vitality=baseVitality+(bonuses.vitality??0);
  const baseMaxHealth=50+baseVitality*10,baseMaxMana=maximumMana(c.id,row.level,advancementBonuses.intelligence??0);
  const maxHealth=50+vitality*10,maxMana=maximumMana(c.id,row.level,(bonuses.intelligence??0)+(titleBonuses.intelligence??0)+(advancementBonuses.intelligence??0));
  const equipmentBonuses={strength:bonuses.strength??0,dexterity:bonuses.dexterity??0,
    intelligence:bonuses.intelligence??0,vitality:bonuses.vitality??0,
    weaponPower:bonuses.weaponPower??0,defense:bonuses.defense??0};
  return {id:row.id,name:row.name,classId:c.id,className:advancement?.name??c.name,...(advancement?{baseClassName:c.name,advancedClassId:advancement.id,advancement}:{}),level:row.level,xp:row.xp,gold:row.gold,
    xpForNextLevel:row.level>=100?null:100*row.level,
    baseStats:{strength:baseStrength,dexterity:baseDexterity,intelligence:baseIntelligence,vitality:baseVitality,
      weaponPower:0,defense:0,maxHealth:baseMaxHealth,maxMana:baseMaxMana},
    equipmentBonuses,titleBonuses,skillBonuses,...(relic?{relicBonuses,equippedRelicId:relic.id}:{}),equippedTitleId:title?.id??null,equippedTitle:title?.name??null,displayName:title?`${row.name} · ${title.name}`:row.name,
    stats:{strength,dexterity,intelligence,vitality,...(weaponPower>0?{weaponPower}:{}),...(defense>0?{defense}:{}),maxHealth,maxMana,
      health:Math.max(0,Math.min(maxHealth,Number.isInteger(row.health)?row.health:maxHealth)),
      mana:Math.max(0,Math.min(maxMana,Number.isInteger(row.mana)?row.mana:maxMana))}};
}
export function savedCharacterView(db,row){
  return characterView(row,equipmentBonusesForCharacter(db,row.id),equippedTitleForCharacter(db,row),skillSnapshot(db,row).bonuses,equippedRelicForCharacter(db,row),earnedAdvancement(db,row));
}
export function createCharacters(db,{clock=Date.now}={}) {
  const list=db.prepare('SELECT id,name,class_id,level,xp,gold,health,mana FROM characters WHERE account_id=? ORDER BY created_at,id');
  const byName=db.prepare('SELECT 1 FROM characters WHERE name=? COLLATE NOCASE');
  const insert=db.prepare('INSERT INTO characters(id,account_id,name,class_id,health,mana) VALUES (?,?,?,?,?,?)');
  const read=db.prepare('SELECT id,name,class_id,level,xp,gold,health,mana FROM characters WHERE id=? AND account_id=?');
  return async function characters(request,path,json) {
    if(path!=='/api/characters'&&path!=='/api/characters/delete')return json({error:'not_found'},404);
    if(path==='/api/characters/delete'&&request.method!=='POST')return json({error:'method_not_allowed'},405,{Allow:'POST'});
    if(!['GET','POST'].includes(request.method))return json({error:'method_not_allowed'},405,{Allow:'GET, POST'});
    if(request.method==='POST'&&request.headers.get('origin')!==new URL(request.url).origin)return json({error:'invalid_origin'},403);
    const account=authenticatedAccount(db,request,clock);
    if(!account)return json({error:'not_authenticated'},401);
    if(request.method==='GET')return json({characters:list.all(account.id).map(row=>savedCharacterView(db,row)),classes:Object.values(classes),maxCharacters});
    if(request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')return json({error:'invalid_content_type'},415);
    const raw=await request.text();if(Buffer.byteLength(raw)>2048)return json({error:'body_too_large'},413);
    let body;try{body=JSON.parse(raw);}catch{return json({error:'invalid_json'},400);}
    if(path==='/api/characters/delete'){
      if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).length!==3||typeof body.characterId!=='string'||typeof body.confirmName!=='string'||body.confirmDelete!==true)return json({error:'confirmation_required'},400);
      const current=authenticatedAccount(db,request,clock);
      if(!current||current.id!==account.id)return json({error:'not_authenticated'},401);
      db.exec('BEGIN IMMEDIATE');
      try{
        const hero=read.get(body.characterId,current.id);
        if(!hero){db.exec('ROLLBACK');return json({error:'not_found'},404);}
        if(body.confirmName!==hero.name){db.exec('ROLLBACK');return json({error:'confirmation_mismatch'},400);}
        // Explicit dependency order; every delete is scoped to the verified owned hero.
        db.prepare('DELETE FROM encounter_potion_usage WHERE encounter_id IN (SELECT id FROM combat_encounters WHERE character_id=?)').run(hero.id);
        for(const table of ['character_equipment','character_items','equipment_buyback','character_consumables','combat_encounters'])db.prepare(`DELETE FROM ${table} WHERE character_id=?`).run(hero.id);
        db.prepare('DELETE FROM characters WHERE id=? AND account_id=?').run(hero.id,current.id);
        db.exec('COMMIT');return json({ok:true,deletedCharacterId:hero.id});
      }catch(error){try{db.exec('ROLLBACK');}catch{}throw error;}
    }
    if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).length!==2||!Object.hasOwn(body,'name')||!Object.hasOwn(body,'classId')||typeof body.name!=='string'||!/^[A-Za-z][A-Za-z0-9_]{2,23}$/.test(body.name)||typeof body.classId!=='string'||!Object.hasOwn(classes,body.classId))return json({error:'invalid_input'},400);
    // Recheck session after the awaited body read, then perform all writes synchronously.
    const current=authenticatedAccount(db,request,clock);
    if(!current||current.id!==account.id)return json({error:'not_authenticated'},401);
    db.exec('BEGIN IMMEDIATE');
    try {
      if(list.all(current.id).length>=maxCharacters){db.exec('ROLLBACK');return json({error:'character_limit'},409);}
      if(byName.get(body.name)){db.exec('ROLLBACK');return json({error:'name_unavailable'},409);}
      const id=randomUUID(),definition=classes[body.classId];
      insert.run(id,current.id,body.name,body.classId,50+definition.vitality*10,maximumMana(definition.id,1));
      const result=characterView(read.get(id,current.id));db.exec('COMMIT');return json({character:result},201);
    }catch(error){try{db.exec('ROLLBACK');}catch{}throw error;}
  };
}
