// Title rewards are server-owned, deliberately small, and never stack.
// No Vitality/Intelligence bonuses in this pass: swapping titles cannot change HP/MP maxima.
const titleDefinitions=Object.freeze([
 ['first_blood','First Blood','Ashborn','Win your first battle.','wins',1,{weaponPower:1}],
 ['veteran','Seasoned Adventurer','Veteran of the Ash','Win 100 battles.','wins',100,{weaponPower:2}],
 ['explorer','Wilds Explorer','Wilds Wanderer','Defeat 20 different enemy types.','variety',20,{dexterity:2}],
 ['level_10','Growing Power','Flamekeeper','Reach level 10.','level',10,{strength:1,dexterity:1}],
 ['level_30','Forged in Ash','Ashen Champion','Reach level 30.','level',30,{weaponPower:2,defense:1}],
 ['tower_10','Tower Challenger','Towerbreaker','Clear Tower floor 10.','tower',10,{defense:2}],
 ['tower_25','Hollow Sanctum','Hollow Conqueror','Clear Tower floor 25.','tower',25,{weaponPower:2,defense:2}],
 ['level_50','Beyond the Flame','Eternal Ember','Reach level 50.','level',50,{weaponPower:3,defense:1}]
].map(([id,name,title,description,metric,target,bonuses])=>Object.freeze({id,name,title,description,metric,target,bonuses:Object.freeze(bonuses)})));
function lifetimeProgress(db,hero){
 return {...db.prepare("SELECT count(*) wins,count(DISTINCT enemy_id) variety,coalesce(max(tower_floor),0) tower FROM combat_encounters WHERE character_id=? AND status='victory'").get(hero.id),level:hero.level};
}
function achievementView(def,progress){
 const {metric,...publicDef}=def,value=progress[metric];
 return {...publicDef,progress:Math.min(value,def.target),unlocked:value>=def.target};
}
// A reusable, verified public title projection for roster and future ranking rows.
export function equippedTitleForCharacter(db,hero){
 const id=db.prepare('SELECT title_id FROM character_titles WHERE character_id=?').get(hero.id)?.title_id;
 const def=titleDefinitions.find(d=>d.id===id);
 if(!def)return null;
 const earned=achievementView(def,lifetimeProgress(db,hero));
 return earned.unlocked?{id:earned.id,name:earned.title,bonuses:earned.bonuses}:null;
}
export function journalSnapshot(db,hero,now=Date.now()) {
 const day=new Date(now).toISOString().slice(0,10);
 const daily=db.prepare("SELECT count(*) wins,count(DISTINCT enemy_id) variety FROM combat_encounters WHERE character_id=? AND status='victory' AND completed_at>=? AND completed_at<?").get(hero.id,day,new Date(Date.parse(day)+86400000).toISOString().slice(0,10));
 const lifetime=lifetimeProgress(db,hero);
 const claims=new Set(db.prepare('SELECT quest_id FROM daily_quest_claims WHERE character_id=? AND day=?').all(hero.id,day).map(x=>x.quest_id));
 const quests=[['victories','Keep the Flame','Win five battles today.',5,35,daily.wins],['variety','Across the Wilds','Defeat three different enemy types today.',3,50,daily.variety]].map(([id,name,description,target,gold,value])=>({id,name,description,target,gold,progress:Math.min(value,target),claimed:claims.has(id)}));
 const achievements=titleDefinitions.map(def=>achievementView(def,lifetime));
 const selected=db.prepare('SELECT title_id FROM character_titles WHERE character_id=?').get(hero.id)?.title_id;
 const equipped=achievements.find(a=>a.id===selected&&a.unlocked)??null;
 return {day,quests,achievements,equippedTitleId:equipped?.id??null,equippedTitle:equipped?.title??null,equippedTitleBonuses:equipped?.bonuses??{}};
}
