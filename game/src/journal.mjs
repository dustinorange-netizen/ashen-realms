import {expandedAreas} from './expanded-areas.mjs';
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
 ['tower_30','Frostbound Spire','Frostbreaker','Clear Tower floor 30.','tower',30,{weaponPower:3,defense:2}],
 ['tower_35','Ascendant Bastion','Bastionbreaker','Clear Tower floor 35.','tower',35,{weaponPower:3,defense:3}],
 ['tower_40','Ember Throne','Throne of Cinders','Clear Tower floor 40.','tower',40,{weaponPower:4,defense:3}],
 ['tower_45','Astral Citadel','Astral Vanquisher','Clear Tower floor 45.','tower',45,{weaponPower:4,defense:4}],
 ['tower_50','Eternal Summit','Monarchslayer','Clear Tower floor 50.','tower',50,{weaponPower:5,defense:5}],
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
const relicDefinitions=[
 ['ashglass_shard','Ashglass Shard','Win 25 battles.','wins',25,{weaponPower:2}],
 ['warden_seal','Warden Seal','Defeat 12 distinct enemy types.','variety',12,{defense:2}],
 ['spire_heart','Spire Heart','Clear Trial Tower floor 25.','tower',25,{weaponPower:1,defense:2}]
].map(([id,name,description,metric,target,bonuses])=>({id,name,description,metric,target,bonuses}));
export function equippedRelicForCharacter(db,hero){
 const id=db.prepare('SELECT relic_id FROM character_relics WHERE character_id=?').get(hero.id)?.relic_id;
 const definition=relicDefinitions.find(relic=>relic.id===id);
 if(!definition)return null;
 const relic=achievementView(definition,lifetimeProgress(db,hero));
 return relic.unlocked?relic:null;
}
const companionDefinitions=[
 ['ember_fox','Ember Fox','Win 10 battles.','wins',10,'{bonus} extra Gold after a hunt victory.',{huntGold:2}],
 ['moonveil_moth','Moonveil Moth','Defeat 8 distinct enemy types.','variety',8,'Recover up to {bonus} Mana after a victory.',{mana:2}],
 ['mossback_tortoise','Mossback Tortoise','Clear Trial Tower floor 10.','tower',10,'Recover up to {bonus} Health after a victory.',{health:3}]
].map(([id,name,description,metric,target,perk,bonuses])=>({id,name,description,metric,target,perk,bonuses}));
const companionBondThresholds=Object.freeze([0,20,60]);
const companionBondCap=companionBondThresholds.at(-1);
const readBondRank=wins=>companionBondThresholds.filter(threshold=>wins>=threshold).length;
function companionView(definition,lifetime,wins){
 const companion=achievementView(definition,lifetime);
 const rank=readBondRank(wins);
 const bonuses=Object.fromEntries(Object.entries(companion.bonuses).map(([key,value])=>[key,value+rank-1]));
 return {...companion,bonuses,perk:companion.perk.replace('{bonus}',String(Object.values(bonuses)[0])),
   bond:{rank,wins,next:companionBondThresholds[rank]??null}};
}
export function recordCompanionVictory(db,heroId,companion){
 if(!companion||companion.bond.wins>=companionBondCap)return null;
 const {wins}=db.prepare(`INSERT INTO companion_bonds(character_id,companion_id,wins) VALUES (?,?,1)
 ON CONFLICT(character_id,companion_id) DO UPDATE SET wins=min(?,wins+1) RETURNING wins`).get(heroId,companion.id,companionBondCap);
 const rank=readBondRank(wins);
 return rank>companion.bond.rank?rank:null;
}
export function equippedCompanionForCharacter(db,hero){
 const id=db.prepare('SELECT companion_id FROM character_companions WHERE character_id=?').get(hero.id)?.companion_id;
 const definition=companionDefinitions.find(companion=>companion.id===id);
 if(!definition)return null;
 const wins=db.prepare('SELECT wins FROM companion_bonds WHERE character_id=? AND companion_id=?').get(hero.id,id)?.wins??0;
 const companion=companionView(definition,lifetimeProgress(db,hero),wins);
 return companion.unlocked?companion:null;
}
// Calendar-based rotation, with stable claim slots and unchanged reward budgets.
// The current release's day/week keep the original objectives. Never use random rolls.
const rotationEpoch=Date.parse('2026-12-07T00:00:00Z');
const dayMs=86400000;
const dailyVariety=Object.freeze([
 ['Across the Wilds','Defeat three different enemy types today.',3,'variety','variety'],
 ['Steel and Resolve','Win four battles today without using a potion in those encounters.',4,'noPotions','victories']
]);
const weeklyVariety=Object.freeze([
 ['Chronicle of the Wilds','Defeat eight different enemy types this week.',8,'variety','variety'],
 ['The Unbroken Vigil','Win twelve battles this week without using a potion in those encounters.',12,'noPotions','victories'],
 ['Days of Adventure','Win a battle on three different UTC days this week. Days need not be consecutive.',3,'activeDays','variety']
]);
const expandedDailyVariety=Object.freeze([
 ['Measured Strikes','Defeat two different enemy types today without using potions in those encounters.',2,'potionFreeVariety','variety'],
 ...dailyVariety,
 ['Know Your Foe','Defeat the same enemy type three times today.',3,'repeatVictories','victories']
]);
const expandedWeeklyVariety=Object.freeze([
 ['The Unspent Flask','Defeat five different enemy types this week without using potions in those encounters.',5,'potionFreeVariety','variety'],
 ...weeklyVariety,
 ['Pattern of Victory','Defeat the same enemy type ten times this week. Wins can come from different locations.',10,'repeatVictories','victories']
]);
function rotationDefinition(period,days,original,expanded,start){
 const date=Date.parse(period+'T00:00:00Z');
 const catalog=date>=start?expanded:original;
 const epoch=date>=start?start:rotationEpoch;
 const index=Math.max(0,Math.floor((date-epoch)/(days*dayMs)))%catalog.length;
 return catalog[index];
}
function periodProgress(db,hero,start,end){
 return db.prepare(`WITH victories AS (
 SELECT e.enemy_id,e.area_id,e.hunt_id,e.tower_floor,e.completed_at,
   p.encounter_id IS NULL AS potion_free,
   count(*) OVER (PARTITION BY e.enemy_id) AS wins_against_foe
 FROM combat_encounters e LEFT JOIN encounter_potion_usage p ON p.encounter_id=e.id
 WHERE e.character_id=? AND e.status='victory' AND e.completed_at>=? AND e.completed_at<?
 )
 SELECT count(*) wins,count(DISTINCT enemy_id) variety,
 count(DISTINCT CASE WHEN area_id IS NOT NULL AND hunt_id IS NULL THEN enemy_id END) regional,
 count(hunt_id) hunts,count(tower_floor) tower,
 count(CASE WHEN potion_free THEN 1 END) noPotions,
 count(DISTINCT substr(completed_at,1,10)) activeDays,
 count(DISTINCT CASE WHEN potion_free THEN enemy_id END) potionFreeVariety,
 coalesce(max(wins_against_foe),0) repeatVictories
 FROM victories`).get(hero.id,start,end);
}
function varietyContract(id,definition,gold,progress,claims){
 const [name,description,target,metric,emblem]=definition;
 const claimed=claims.has(id);
 // The slot, not the variant, owns the claim. A claim made before an upgrade
 // still consumes the slot even if that period's objective differs in this build.
 return {id,name,description,target,gold,progress:claimed?target:Math.min(progress[metric],target),claimed,rotating:true,emblem};
}
// Grandfather the current week; use victories before Monday to freeze track eligibility.
const weeklyRebalanceStart='2026-12-14';
function weeklyVeteran(db,hero,weekStart){
 const route=db.prepare("SELECT count(DISTINCT route_node) n FROM combat_encounters WHERE character_id=? AND status='victory' AND route_node IS NOT NULL AND completed_at<?").get(hero.id,weekStart).n;
 if(route!==5)return false;
 const rows=db.prepare("SELECT DISTINCT area_id,enemy_id FROM combat_encounters WHERE character_id=? AND status='victory' AND area_id IS NOT NULL AND hunt_id IS NULL AND completed_at<?").all(hero.id,weekStart);
 const wins=new Set(rows.map(r=>r.area_id+':'+r.enemy_id));
 return expandedAreas.slice(0,3).every(a=>a.enemies.every(e=>wins.has(a.id+':'+e.id)));
}
const veteranRotations=Object.freeze([
 ['The Unspent Flask','Defeat fifteen different enemy types this week without using potions.',15,'potionFreeVariety','variety'],
 ['Chronicle of the Wilds','Defeat twenty-five different enemy types this week.',25,'variety','variety'],
 ['The Unbroken Vigil','Win sixty battles this week without using potions.',60,'noPotions','victories'],
 ['Days of Adventure','Win battles on five different UTC days this week.',5,'activeDays','variety'],
 ['Pattern of Victory','Defeat the same enemy type forty times this week.',40,'repeatVictories','victories']
]);
function rebalanceWeekly(db,hero,weekStart,weekEnd,weekly,claims){
 const veteran=weeklyVeteran(db,hero,weekStart);
 const contract=(id,name,description,target,gold,value,emblem)=>({id,name,description,target,gold,progress:claims.has(id)?target:Math.min(value,target),claimed:claims.has(id),emblem});
 const vault=db.prepare('SELECT count(*) n FROM gemstone_vault_clears WHERE character_id=? AND utc_day>=? AND utc_day<?').get(hero.id,weekStart,weekEnd).n;
 const rotation=veteran?rotationDefinition(weekStart,7,veteranRotations,veteranRotations,Date.parse(weeklyRebalanceStart+'T00:00:00Z')):rotationDefinition(weekStart,7,weeklyVariety,expandedWeeklyVariety,Date.parse('2026-12-28T00:00:00Z'));
 const starterRotation=rotation[3]==='variety'?[rotation[0],'Defeat five different enemy types this week.',5,rotation[3],rotation[4]]:rotation;
 const quests=[contract('weekly_victories','A Flame Unbroken',`Win ${veteran?150:40} battles this week.`,veteran?150:40,veteran?1500:250,weekly.wins,'victories'),varietyContract('weekly_variety',veteran?rotation:starterRotation,veteran?1000:90,weekly,claims)];
 if(veteran)quests.push(
  contract('weekly_hunts','The Hunter’s Oath','Complete 25 repeatable hunt contracts this week.',25,1000,weekly.hunts,'hunts'),
  contract('weekly_tower','The Spire’s Calling','Win 30 Trial Tower battles this week, including replays.',30,1000,weekly.tower,'tower'),
  contract('weekly_vault','Treasures of the Deep','Earn 10 Gemstone Vault clear rewards this week (two daily rewards available).',10,1000,vault,'variety'));
 else quests.push(
  contract('weekly_starter_resolve','Steady Resolve','Win 15 battles without potions this week.',15,150,weekly.noPotions,'victories'),
  contract('weekly_starter_variety','Know the Wilds','Defeat five different enemy types this week.',5,150,weekly.variety,'variety'),
  contract('weekly_starter_repeat','Practice Makes Perfect','Defeat the same enemy type ten times this week.',10,150,weekly.repeatVictories,'victories'));
 const claimed=claims.has('weekly_completion');
 quests.push({id:'weekly_completion',name:'Weekly Chronicle Completion',description:'Claim all five weekly contract rewards.',target:5,progress:claimed?5:quests.filter(q=>q.claimed).length,gold:veteran?2000:300,claimed,emblem:'variety',bonus:true,potions:veteran?2:1,gemStars:veteran?2:0});
 return {quests,track:veteran?'veteran':'starter'};
}
export function journalSnapshot(db,hero,now=Date.now()) {
 const day=new Date(now).toISOString().slice(0,10);
 const daily=periodProgress(db,hero,day,new Date(Date.parse(day)+dayMs).toISOString().slice(0,10));
 const midnight=Date.parse(day+'T00:00:00Z');
 const weekStart=new Date(midnight-((new Date(midnight).getUTCDay()+6)%7)*86400000).toISOString().slice(0,10);
 const weekEnd=new Date(Date.parse(weekStart)+7*86400000).toISOString().slice(0,10);
 const weekly=periodProgress(db,hero,weekStart,weekEnd);
 const weeklyClaims=new Set(db.prepare('SELECT quest_id FROM weekly_quest_claims WHERE character_id=? AND week_start=?').all(hero.id,weekStart).map(x=>x.quest_id));
 let weeklyQuests=[['weekly_victories','A Flame Unbroken','Win 25 battles this week.',25,100,weekly.wins],['weekly_hunts','The Hunter’s Oath','Complete six repeatable hunt contracts this week. Requires unlocked hunts.',6,75,weekly.hunts],['weekly_tower','The Spire’s Calling','Win six Trial Tower battles this week, including replays. Requires Tower access.',6,75,weekly.tower]].map(([id,name,description,target,gold,value])=>({id,name,description,target,gold,progress:Math.min(value,target),claimed:weeklyClaims.has(id)}));
 weeklyQuests.splice(1,0,varietyContract('weekly_variety',rotationDefinition(weekStart,7,weeklyVariety,expandedWeeklyVariety,Date.parse('2026-12-28T00:00:00Z')),90,weekly,weeklyClaims));
 let weeklyTrack='legacy';
 if(weekStart>=weeklyRebalanceStart){const next=rebalanceWeekly(db,hero,weekStart,weekEnd,weekly,weeklyClaims);weeklyQuests=next.quests;weeklyTrack=next.track;}
 const lifetime=lifetimeProgress(db,hero);
 const claims=new Set(db.prepare('SELECT quest_id FROM daily_quest_claims WHERE character_id=? AND day=?').all(hero.id,day).map(x=>x.quest_id));
 const quests=[['victories','Keep the Flame','Win five battles today.',5,35,daily.wins],['regional','Paths Unforgotten','Defeat three distinct regional foes outside hunt contracts. Requires access to the regional map.',3,25,daily.regional],['hunts','The Bounty Ledger','Complete two repeatable hunt contracts. Requires unlocked hunts.',2,30,daily.hunts],['tower','Echoes of the Spire','Win two Trial Tower battles, including replays. Requires Tower access.',2,30,daily.tower]].map(([id,name,description,target,gold,value])=>({id,name,description,target,gold,progress:Math.min(value,target),claimed:claims.has(id)}));
 quests.splice(1,0,varietyContract('variety',rotationDefinition(day,1,dailyVariety,expandedDailyVariety,Date.parse('2026-12-22T00:00:00Z')),50,daily,claims));
 const achievements=titleDefinitions.map(def=>achievementView(def,lifetime));
 const relics=relicDefinitions.map(def=>achievementView(def,lifetime));
 const bonds=new Map(db.prepare('SELECT companion_id,wins FROM companion_bonds WHERE character_id=?').all(hero.id).map(row=>[row.companion_id,row.wins]));
 const companions=companionDefinitions.map(def=>companionView(def,lifetime,bonds.get(def.id)??0));
 const selectedCompanion=db.prepare('SELECT companion_id FROM character_companions WHERE character_id=?').get(hero.id)?.companion_id;
 const equippedCompanionId=companions.some(companion=>companion.id===selectedCompanion&&companion.unlocked)?selectedCompanion:null;
 const selectedRelic=db.prepare('SELECT relic_id FROM character_relics WHERE character_id=?').get(hero.id)?.relic_id;
 const equippedRelicId=relics.some(relic=>relic.id===selectedRelic&&relic.unlocked)?selectedRelic:null;
 const selected=db.prepare('SELECT title_id FROM character_titles WHERE character_id=?').get(hero.id)?.title_id;
 const equipped=achievements.find(a=>a.id===selected&&a.unlocked)??null;
 return {day,quests,weekStart,weekEnd,weeklyQuests,weeklyTrack,achievements,relics,equippedRelicId,companions,equippedCompanionId,equippedTitleId:equipped?.id??null,equippedTitle:equipped?.title??null,equippedTitleBonuses:equipped?.bonuses??{}};
}
