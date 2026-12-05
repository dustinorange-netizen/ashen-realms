// Server-owned, deliberately sparse progression. Existing levels earn points retroactively.
const classes={
 warrior:[['Vanguard','Heavy Blows','Battle Precision','Unyielding Force'],['Bulwark','Iron Guard','Steady Footing','Fortress']],
 mage:[['Arcanist','Arcane Focus','Spell Precision','Runic Force'],['Wardsmith','Arcane Ward','Phase Step','Runic Barrier']],
 ranger:[['Marksman','Sharpened Aim','Hunter Reflexes','Deadly Volley'],['Pathfinder','Trail Guard','Quick Step','Survival Instinct']],
 assassin:[['Executioner','Keen Blades','Lethal Precision','Silent Execution'],['Shadowdancer','Shadow Guard','Ghost Step','Veil of Steel']],
 necromancer:[['Soulweaver','Soul Focus','Grave Precision','Dread Power'],['Gravewarden','Bone Guard','Spectral Step','Death Ward']],
 paladin:[['Crusader','Holy Force','Righteous Aim','Sacred Might'],['Protector','Sacred Guard','Blessed Footing','Divine Bastion']]
};
const labels={weaponPower:'Weapon Power',defense:'Defense',dexterity:'Dexterity',strength:'Strength'};
// Tier II adds a combat mechanic without replacing any previously trained stat bonus.
// Amounts are flat units or percentage points, never client-supplied.
const passiveEffects=Object.freeze({
 warrior_0_1:['armorPenetration',1,'Armor penetration','', 'Ignore up to this much enemy Defense on attacks and class abilities.'],
 warrior_1_1:['damageReduction',2,'Incoming damage reduction','%', 'Reduce damage from enemy hits, rounded up (minimum 1 damage).'],
 mage_0_1:['manaDiscount',1,'Mana saved per cast',' MP','Reduce the cost of Arcane Bolt and Frost Lance, to a minimum of 1 MP.'],
 mage_1_1:['damageReduction',2,'Incoming damage reduction','%', 'Reduce damage from enemy hits, rounded up (minimum 1 damage).'],
 ranger_0_1:['accuracy',1,'Hit chance',' pp','Increase basic attack and ability hit chance (maximum 99%).'],
 ranger_1_1:['dodge',1,'Dodge chance',' pp','Reduce the enemy hit chance by this many percentage points.'],
 assassin_0_1:['criticalChance',1,'Critical chance',' pp','Increase critical hit chance on attacks and Shadow Strike (maximum 95% with this bonus).'],
 assassin_1_1:['dodge',1,'Dodge chance',' pp','Reduce the enemy hit chance by this many percentage points.'],
 necromancer_0_1:['drainBonus',2,'Soul Drain healing',' pp','Extra healing as a percentage of actual enemy HP removed by Soul Drain.'],
 necromancer_1_1:['damageReduction',2,'Incoming damage reduction','%', 'Reduce damage from enemy hits, rounded up (minimum 1 damage).'],
 paladin_0_1:['smiteHeal',1,'Radiant Smite healing',' pp','Restore an additional percentage of maximum HP on a successful Radiant Smite.'],
 paladin_1_1:['damageReduction',2,'Incoming damage reduction','%', 'Reduce damage from enemy hits, rounded up (minimum 1 damage).']
});
const catalog=Object.freeze(Object.fromEntries(Object.entries(classes).map(([classId,branches])=>[classId,Object.freeze(branches.map(([name,...names],b)=>Object.freeze({id:b?'guard':'power',name,nodes:Object.freeze(names.map((name,i)=>Object.freeze({id:`${classId}_${b}_${i}`,name,minLevel:[5,20,40][i],maxRank:5,stat:b===1?(i===1?'dexterity':'defense'):(i===1?(classId==='warrior'||classId==='paladin'?'strength':'dexterity'):'weaponPower'),prerequisite:i?{id:`${classId}_${b}_${i-1}`,rank:3}:null})))})))])));
export function skillSnapshot(db,hero){
 const branches=catalog[hero.class_id];
 const ranks=new Map(db.prepare('SELECT skill_id,rank FROM character_skills WHERE character_id=?').all(hero.id).map(r=>[r.skill_id,r.rank]));
 const earned=Math.floor(Math.min(100,hero.level)/5);
 const spent=[...ranks.values()].reduce((a,b)=>a+b,0),available=Math.max(0,earned-spent);
 const bonuses={},effects={};
 const view=branches.map(branch=>({...branch,nodes:branch.nodes.map(n=>{
  const rank=ranks.get(n.id)??0;
  if(rank)bonuses[n.stat]=(bonuses[n.stat]??0)+rank;
  const reason=rank>=n.maxRank?'skill_max_rank':hero.level<n.minLevel?'skill_level_locked':n.prerequisite&&(ranks.get(n.prerequisite.id)??0)<n.prerequisite.rank?'skill_prerequisite':available<1?'skill_points_empty':null;
  const definition=passiveEffects[n.id];
  let effect=null;
  if(definition){const [key,perRank,label,unit,description]=definition;const amount=rank*perRank;if(amount)effects[key]=(effects[key]??0)+amount;effect={key,perRank,label,unit,description,amount};}
  return {...n,...(effect?{effect}:{}),statLabel:labels[n.stat],rank,reason,prerequisiteName:n.prerequisite?branch.nodes.find(x=>x.id===n.prerequisite.id).name:null};
 })}));
 return {buildToken:JSON.stringify(view.flatMap(b=>b.nodes.map(n=>n.rank))),earned,spent,available,nextPointLevel:hero.level>=100?null:(earned+1)*5,branches:view,bonuses,effects};
}
// Called only inside the authenticated combat transaction, outside active encounters.
export function allocateSkill(db,hero,skillId,expectedRank){
 const n=skillSnapshot(db,hero).branches.flatMap(b=>b.nodes).find(n=>n.id===skillId);
 if(!n)return 'invalid_skill';
 if(n.rank!==expectedRank)return 'skill_stale_rank';
 if(n.reason)return n.reason;
 db.prepare('INSERT INTO character_skills(character_id,skill_id,rank) VALUES (?,?,1) ON CONFLICT(character_id,skill_id) DO UPDATE SET rank=rank+1').run(hero.id,n.id);
 return null;
}

// Respecialization is free during initial build experimentation. No new points are minted.
export function resetSkills(db,hero,expectedBuild){
 const current=skillSnapshot(db,hero);
 if(current.buildToken!==expectedBuild)return 'skill_stale_build';
 if(!current.spent)return 'skill_reset_empty';
 db.prepare('DELETE FROM character_skills WHERE character_id=?').run(hero.id);
 return null;
}
