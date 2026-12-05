// Shared, server-owned class resource curves. Base Intelligence is represented in
// the starting pool; bonus Intelligence from gear adds class-specific MP.
export const manaCurves=Object.freeze(Object.fromEntries(Object.entries({
  warrior:[44,3,2],mage:[116,5,3],ranger:[52,3,2],assassin:[44,3,2],necromancer:[108,5,3],paladin:[76,4,2]
}).map(([id,curve])=>[id,Object.freeze(curve)])));
export function maximumMana(classId,level,bonusIntelligence=0){
  const [base,growth,gear]=manaCurves[classId];
  return Math.floor(base+Math.max(0,level-1)*growth+Math.max(0,bonusIntelligence)*gear);
}
const rankLevels=Object.freeze([1,10,20,35,50,75]);
const abilities=Object.freeze({
 warrior:['shieldbreaker','Shieldbreaker','A crushing strike that overwhelms armor.',8],
 mage:['arcane_bolt','Arcane Bolt','A focused burst of elemental force.',12],
 ranger:['piercing_shot','Piercing Shot','A precise shot that finds a gap in the guard.',8],
 assassin:['shadow_strike','Shadow Strike','A swift ambush with an increased critical chance.',10],
 necromancer:['soul_drain','Soul Drain','Dark magic that damages the foe and restores health.',12],
 paladin:['radiant_smite','Radiant Smite','A holy blow that also restores a little health.',10]
});
export function classAbility(classId,level,effects={}){
 const [id,name,description,baseCost]=abilities[classId];
 const rank=rankLevels.filter(n=>level>=n).length;
 const baseManaCost=baseCost+Math.floor(Math.max(0,level-1)/2)+2*(rank-1);
 const manaCost=Math.max(1,baseManaCost-(effects.manaDiscount??0));
 return {id,name,description,cooldownTurns:1,rank,maxRank:rankLevels.length,nextRankLevel:rankLevels[rank]??null,
   manaCost,powerBonusPercent:4*(rank-1),...(manaCost<baseManaCost?{baseManaCost,manaDiscount:baseManaCost-manaCost}:{})};
}

// Tactical alternatives use the existing skill budget, not another point pool.
const secondaryCatalog=Object.freeze({
 warrior:['guarded_slash','Guarded Slash',8,0.75,{guard:50},'On hit, halve damage from the immediate counterattack.'],
 mage:['frost_lance','Frost Lance',13,0.75,{enemyMiss:35},'On hit, reduce the immediate counterattack hit chance by 35 percentage points.'],
 ranger:['pinning_shot','Pinning Shot',9,0.75,{enemyMiss:30},'On hit, reduce the immediate counterattack hit chance by 30 percentage points.'],
 assassin:['veil_cut','Veil Cut',11,0.75,{enemyMiss:40},'On hit, reduce the immediate counterattack hit chance by 40 percentage points.'],
 necromancer:['bone_spear','Bone Spear',12,0.85,{penetration:6},'Ignore six additional enemy Defense. Does not heal.'],
 paladin:['aegis_strike','Aegis Strike',10,0.75,{guard:50},'On hit, halve damage from the immediate counterattack. Does not heal.']
});
export function secondaryAbility(classId,level,skills){
 const [id,name,baseCost,powerMultiplier,tactical,description]=secondaryCatalog[classId];
 const prerequisite=skills.branches[1].nodes[0];
 const reason=level<20?'ability_level_locked':prerequisite.rank<3?'ability_prerequisite':null;
 return {id,name,description,cooldownTurns:2,manaCost:Math.max(1,baseCost+Math.floor(Math.max(0,level-1)/2)-(skills.effects.manaDiscount??0)),powerMultiplier,tactical,minLevel:20,prerequisiteName:prerequisite.name,prerequisiteRank:3,unlocked:!reason,reason};
}
