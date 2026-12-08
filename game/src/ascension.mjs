// Relic is a non-tradable quest item derived from a confirmed boss victory.
export const guardian=Object.freeze({id:'ascension_guardian',name:'The Ascension Guardian',level:55,health:4500,attack:145,defense:50,evasion:.08,xp:4200,gold:1500});
const relicNames=Object.freeze({assassin:'Shadow Sigil',warrior:'Warlord Crest',mage:'Archmage Focus',ranger:'Deadeye Emblem',necromancer:'Lich Seal',paladin:'Templar Brand'});
export function ascensionRelic(classId){return Object.hasOwn(relicNames,classId)?{id:`ascension_${classId}`,name:relicNames[classId],classId,kind:'quest_item'}:null;}
// Keep the six base-class IDs stable for existing skills, art, combat and save references.
const advancedClasses=Object.freeze(Object.fromEntries([
 ['assassin','shadowblade','Shadowblade',{dexterity:20,strength:8,vitality:12}],
 ['warrior','warlord','Warlord',{strength:20,dexterity:8,vitality:12}],
 ['mage','archmage','Archmage',{intelligence:20,dexterity:8,vitality:12}],
 ['ranger','deadeye','Deadeye',{dexterity:20,strength:8,vitality:12}],
 ['necromancer','lich','Lich',{intelligence:20,dexterity:8,vitality:12}],
 ['paladin','templar','Templar',{strength:14,intelligence:14,vitality:12}]
].map(([baseClassId,id,name,bonuses])=>[baseClassId,Object.freeze({baseClassId,id,name,bonuses:Object.freeze(bonuses)})])));
export function advancedClassFor(classId){return Object.hasOwn(advancedClasses,classId)?advancedClasses[classId]:null;}
export function earnedAdvancement(db,hero){
 const row=db.prepare('SELECT q.base_class_id,a.advanced_at FROM character_ascension_quests q JOIN character_class_advancements a ON a.character_id=q.character_id WHERE q.character_id=?').get(hero.id);
 return row&&row.base_class_id===hero.class_id?{...advancedClassFor(row.base_class_id),advancedAt:row.advanced_at}:null;
}
export function guardianPhase(health,maxHealth,turn){
 const fraction=health/maxHealth,rank=fraction>.70?1:fraction>.35?2:3;
 const heavy=rank>1&&(turn+1)%4===0;
 return {rank,name:['','Ancient Guardian','Awakened Fury','Ascendant Wrath'][rank],heavy,attackMultiplier:maxHealth===7800?(heavy?(rank===3?1.55:1.40):[0,1,1.12,1.24][rank]):(heavy?(rank===3?1.30:1.20):[0,1,1.08,1.16][rank]),attackName:heavy?(rank===3?'Ascendant Cataclysm':'Runic Rupture'):null};
}
export function ascensionSnapshot(db, hero, midpointMet, encounter=null){
 const accepted=db.prepare('SELECT base_class_id,accepted_at FROM character_ascension_quests WHERE character_id=?').get(hero.id);
 const levelMet=hero.level>=50;
 const defeated=Boolean(accepted&&db.prepare("SELECT 1 FROM combat_encounters WHERE character_id=? AND area_id='class_advancement' AND enemy_id='ascension_guardian' AND status='victory'").get(hero.id));
 const advancement=accepted?earnedAdvancement(db,hero):null;
 const relic=defeated&&!advancement?ascensionRelic(accepted.base_class_id):null;
 const target=advancedClassFor(hero.class_id);
 const advancementAvailable=Boolean(relic&&target&&accepted.base_class_id===hero.class_id&&midpointMet&&levelMet&&encounter?.status!=='active');
 return {name:'The Trial of Ascension',levelMet,midpointMet,accepted:Boolean(accepted),acceptedAt:accepted?.accepted_at??null,
  canAccept:midpointMet&&levelMet&&!accepted&&encounter?.status!=='active',
  status:advancement?'advanced':defeated?'relic_earned':accepted?'accepted':!midpointMet?'undiscovered':!levelMet?'level_locked':'available',
  bossAvailable:Boolean(accepted&&accepted.base_class_id===hero.class_id&&midpointMet&&levelMet&&!defeated&&encounter?.status!=='active'),bossDefeated:defeated,relic,boss:guardian,target,advancement,advancementAvailable};
}
