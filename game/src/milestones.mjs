import {advancedClassFor,ascensionRelic,earnedAdvancement} from './ascension.mjs';
import {maximumMana} from './progression.mjs';
import {classAbility,secondaryAbility,offensiveAbility,advancedAbility} from './progression.mjs';
import {skillSnapshot} from './skills.mjs';
import {journalSnapshot} from './journal.mjs';
const attributes=['maxHealth','maxMana','strength','dexterity','intelligence','vitality','weaponPower','defense'];
export function recordVictoryMilestone(db,{before,after,previousAchievements,encounterId,towerReward,frontierReward,now}){
 const oldSkills=skillSnapshot(db,{id:after.id,class_id:after.classId,level:before.level});
 const newSkills=skillSnapshot(db,{id:after.id,class_id:after.classId,level:after.level});
 const effects=newSkills.effects;
 const oldAbility=classAbility(before.classId,before.level,effects),newAbility=classAbility(after.classId,after.level,effects);
 const level=after.level>before.level?{from:before.level,to:after.level,stats:attributes.map(key=>({key,from:before.stats[key]??0,to:after.stats[key]??0})).filter(s=>s.from!==s.to)}:null;
 if(level){
  level.skillPointsGained=newSkills.earned-oldSkills.earned;level.unspentSkillPoints=newSkills.available;
  const newTech=[secondaryAbility(after.classId,after.level,newSkills),offensiveAbility(after.classId,after.level,newSkills)];
  level.techniques=newTech.filter(a=>before.level<a.minLevel&&after.level>=a.minLevel).map(a=>({name:a.name,description:a.description,unlocked:a.unlocked,prerequisiteName:a.prerequisiteName,prerequisiteRank:a.prerequisiteRank}));
  level.newSkillNodes=newSkills.branches.flatMap(b=>b.nodes).filter(n=>before.level<n.minLevel&&after.level>=n.minLevel).map(n=>({name:n.name,prerequisiteName:n.prerequisiteName,prerequisiteRank:n.prerequisite?.rank??0}));
  level.ascensionLevelReached=before.level<50&&after.level>=50;
 }
 const earnedClass=earnedAdvancement(db,{id:after.id,class_id:after.classId});
 const techniqueMasteries=level?[...[secondaryAbility,offensiveAbility].map(fn=>[fn(before.classId,before.level,oldSkills),fn(after.classId,after.level,newSkills)]),[advancedAbility(before.classId,before.level,oldSkills.effects,earnedClass),advancedAbility(after.classId,after.level,newSkills.effects,earnedClass)]].filter(([a,b])=>a?.unlocked&&b?.unlocked&&b.rank>a.rank).map(([a,b])=>({name:b.name,from:a.rank,to:b.rank,oldPower:a.powerBonusPercent,newPower:b.powerBonusPercent,oldCost:a.manaCost,newCost:b.manaCost,nextRankLevel:b.nextRankLevel})):[];
 const mastery=newAbility.rank>oldAbility.rank?{name:newAbility.name,from:oldAbility.rank,to:newAbility.rank,oldPower:oldAbility.powerBonusPercent,newPower:newAbility.powerBonusPercent,oldCost:oldAbility.manaCost,newCost:newAbility.manaCost,nextRankLevel:newAbility.nextRankLevel}:null;
 const earned=new Set(previousAchievements.filter(a=>a.unlocked).map(a=>a.id));
 const achievements=journalSnapshot(db,after,now).achievements.filter(a=>a.unlocked&&!earned.has(a.id)).map(({id,name,title,bonuses})=>({id,name,title,bonuses}));
 const rewards=[towerReward,frontierReward].filter(r=>r&&['epic','legendary'].includes(r.rarity)).map(({name,rarity})=>({name,rarity}));
 if(!level&&!mastery&&!achievements.length&&!rewards.length)return null;
 const event={id:encounterId,characterId:after.id,heroName:after.name,at:new Date(now).toISOString(),level,mastery,techniqueMasteries,achievements,rewards};
 db.prepare('INSERT INTO character_milestones(character_id,encounter_id,created_at,payload_json) VALUES (?,?,?,?)').run(after.id,encounterId,event.at,JSON.stringify(event));
 return event;
}
const advancementId='class-advancement';
function advancementEvent(hero,advancedAt,level=null){
 const target=advancedClassFor(hero.class_id);if(!target)return null;
 const bonuses={...target.bonuses,maxHealth:10*(target.bonuses.vitality??0),maxMana:maximumMana(hero.class_id,1,target.bonuses.intelligence??0)-maximumMana(hero.class_id,1)};
 const at=new Date(advancedAt.includes('T')?advancedAt:advancedAt.replace(' ','T')+'Z').toISOString();
 return {id:advancementId,characterId:hero.id,heroName:hero.name,at,level:null,mastery:null,achievements:[],rewards:[],advancement:{baseClassId:hero.class_id,name:target.name,advancedClassId:target.id,level,bonuses,relicName:ascensionRelic(hero.class_id).name,auraUnlocked:true}};
}
export function recordAdvancementMilestone(db,hero,advancedAt){
 const event=advancementEvent(hero,advancedAt,hero.level);
 const ability=advancedAbility(hero.class_id,hero.level,skillSnapshot(db,hero).effects,advancedClassFor(hero.class_id));
 if(ability)event.advancement.ability={name:ability.name,rank:ability.rank,description:ability.description,manaCost:ability.manaCost};
 db.prepare('INSERT INTO character_milestones(character_id,encounter_id,created_at,payload_json) VALUES (?,?,?,?)').run(hero.id,event.id,event.at,JSON.stringify(event));return event;
}
export function milestoneHistory(db,characterId){
 const events=db.prepare('SELECT payload_json FROM character_milestones WHERE character_id=? ORDER BY created_at DESC,rowid DESC LIMIT 50').all(characterId).map(r=>JSON.parse(r.payload_json));
 const saved=db.prepare('SELECT payload_json FROM character_milestones WHERE character_id=? AND encounter_id=?').get(characterId,advancementId);
 if(!events.some(e=>e.id===advancementId)){
  const row=db.prepare('SELECT c.id,c.name,c.class_id,a.advanced_at FROM characters c JOIN character_class_advancements a ON a.character_id=c.id JOIN character_ascension_quests q ON q.character_id=c.id AND q.base_class_id=c.class_id WHERE c.id=?').get(characterId);
  const event=saved?JSON.parse(saved.payload_json):row?advancementEvent(row,row.advanced_at):null;
  if(event){if(events.length===50)events.pop();events.push(event);events.sort((a,b)=>Date.parse(b.at)-Date.parse(a.at));}
 }
 return events;
}
