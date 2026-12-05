import {classAbility} from './progression.mjs';
import {skillSnapshot} from './skills.mjs';
import {journalSnapshot} from './journal.mjs';
const attributes=['maxHealth','maxMana','strength','dexterity','intelligence','vitality','weaponPower','defense'];
export function recordVictoryMilestone(db,{before,after,previousAchievements,encounterId,towerReward,frontierReward,now}){
 const effects=skillSnapshot(db,{id:after.id,class_id:after.classId,level:after.level}).effects;
 const oldAbility=classAbility(before.classId,before.level,effects),newAbility=classAbility(after.classId,after.level,effects);
 const level=after.level>before.level?{from:before.level,to:after.level,stats:attributes.map(key=>({key,from:before.stats[key]??0,to:after.stats[key]??0})).filter(s=>s.from!==s.to)}:null;
 const mastery=newAbility.rank>oldAbility.rank?{name:newAbility.name,from:oldAbility.rank,to:newAbility.rank,oldPower:oldAbility.powerBonusPercent,newPower:newAbility.powerBonusPercent,oldCost:oldAbility.manaCost,newCost:newAbility.manaCost,nextRankLevel:newAbility.nextRankLevel}:null;
 const earned=new Set(previousAchievements.filter(a=>a.unlocked).map(a=>a.id));
 const achievements=journalSnapshot(db,after,now).achievements.filter(a=>a.unlocked&&!earned.has(a.id)).map(({id,name,title,bonuses})=>({id,name,title,bonuses}));
 const rewards=[towerReward,frontierReward].filter(r=>r&&['epic','legendary'].includes(r.rarity)).map(({name,rarity})=>({name,rarity}));
 if(!level&&!mastery&&!achievements.length&&!rewards.length)return null;
 const event={id:encounterId,characterId:after.id,heroName:after.name,at:new Date(now).toISOString(),level,mastery,achievements,rewards};
 db.prepare('INSERT INTO character_milestones(character_id,encounter_id,created_at,payload_json) VALUES (?,?,?,?)').run(after.id,encounterId,event.at,JSON.stringify(event));
 return event;
}
export function milestoneHistory(db,characterId){
 return db.prepare('SELECT payload_json FROM character_milestones WHERE character_id=? ORDER BY created_at DESC,rowid DESC LIMIT 50').all(characterId).map(r=>JSON.parse(r.payload_json));
}
