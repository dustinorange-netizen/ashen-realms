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
 const baseManaCost=baseCost+5*(rank-1);
 const nextRankManaCost=rank<rankLevels.length?Math.max(1,baseCost+5*rank-(effects.manaDiscount??0)):null;
 const manaCost=Math.max(1,baseManaCost-(effects.manaDiscount??0));
 return {id,name,description,cooldownTurns:1,rank,maxRank:rankLevels.length,nextRankLevel:rankLevels[rank]??null,
   manaCost,nextRankManaCost,powerBonusPercent:4*(rank-1),...(manaCost<baseManaCost?{baseManaCost,manaDiscount:baseManaCost-manaCost}:{})};
}

// Technique mastery is automatic, but never bypasses the original branch gate.
// Relative base-stat power increases by four percent and MP by three per rank.
const tacticalRankLevels=Object.freeze([20,35,50,65,80,95]);
const offensiveRankLevels=Object.freeze([40,55,70,85,100]);
function techniqueMastery(level,levels,baseCost,powerMultiplier,effects){
 const rank=levels.filter(n=>level>=n).length,steps=Math.max(0,rank-1);
 const discount=effects.manaDiscount??0,baseManaCost=baseCost+3*steps;
 return {rank,maxRank:levels.length,nextRankLevel:levels[rank]??null,
  manaCost:Math.max(1,baseManaCost-discount),nextRankManaCost:rank<levels.length?Math.max(1,baseCost+3*Math.max(0,rank)-discount):null,
  powerBonusPercent:4*steps,powerMultiplier:powerMultiplier*(1+0.04*steps),...(discount?{baseManaCost,manaDiscount:Math.min(discount,baseManaCost-1)}:{})};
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
 return {id,name,description,cooldownTurns:2,...techniqueMastery(level,tacticalRankLevels,baseCost+9,powerMultiplier,skills.effects),tactical,minLevel:20,prerequisiteName:prerequisite.name,prerequisiteRank:3,unlocked:!reason,reason};
}

// Third techniques trade sustained output for class-specific burst or reliability.
const offensiveCatalog=Object.freeze({
 warrior:['sundering_cleave','Sundering Cleave',12,1.45,{penetration:12},'A powerful cleave that ignores twelve additional enemy Defense.'],
 mage:['runic_burst','Runic Burst',17,1.50,{},'A powerful burst with 50% more base stat power.'],
 ranger:['eagle_eye_shot','Eagle Eye Shot',13,1.42,{accuracyBonus:10},'A high-power precise shot with 10 extra percentage points of hit chance, capped at 99%.'],
 assassin:['night_pierce','Night Pierce',13,1.45,{penetration:10,criticalBonus:15},'A burst strike with ten additional armor penetration and 15 percentage points of critical chance.'],
 necromancer:['grave_rupture','Grave Rupture',17,1.52,{},'A wrathful cast with 52% more base stat power. Grants no healing.'],
 paladin:['judgment_strike','Judgment Strike',15,1.45,{criticalBonus:12},'A powerful strike with 12 extra percentage points of critical chance, capped at 95%. Grants no healing.']
});
export function offensiveAbility(classId,level,skills){
 const [id,name,baseCost,powerMultiplier,tactical,description]=offensiveCatalog[classId];
 const prerequisite=skills.branches[0].nodes[0];
 const minLevel=40,prerequisiteRank=3;
 const reason=level<minLevel?'ability_level_locked':prerequisite.rank<prerequisiteRank?'ability_prerequisite':null;
 return {id,name,description,cooldownTurns:3,
   ...techniqueMastery(level,offensiveRankLevels,baseCost+19,powerMultiplier,skills.effects),
   tactical,minLevel,prerequisiteName:prerequisite.name,prerequisiteRank,unlocked:!reason,reason};
}

// Ascendant techniques are earned by completing class advancement, never by level alone.
// Each has a distinct immediate combat effect; no new persistent buff state is required.
const ascendantRankLevels=Object.freeze([50,70,90]);
const ascendantCatalog=Object.freeze({
 assassin:['shadowblade','phantom_execution','Phantom Execution',38,1.85,4,{penetration:18,criticalBonus:20},'A devastating shadow strike that ignores 18 additional Defense and gains 20 percentage points of critical chance (cap 95%).'],
 warrior:['warlord','iron_dominion','Iron Dominion',32,1.60,3,{guard:50,penetration:8},'A crushing blow that ignores 8 additional Defense and halves the immediate counterattack on hit.'],
 mage:['archmage','astral_overload','Astral Overload',46,1.85,4,{manaRefund:25},'A massive arcane burst. On hit, refunds 25% of the Mana spent (rounded down).'],
 ranger:['deadeye','horizon_breaker','Horizon Breaker',35,1.78,3,{penetration:22,accuracyBonus:12},'A precise long-range strike that ignores 22 additional Defense and gains 12 percentage points of hit chance (cap 99%).'],
 necromancer:['lich','soul_requiem','Soul Requiem',42,1.65,4,{lifeSteal:35},'A surge of necrotic power that restores Health equal to 35% of actual damage dealt.'],
 paladin:['templar','celestial_verdict','Celestial Verdict',38,1.60,4,{healMax:10},'A holy judgment that restores 10% of maximum Health on a successful hit.']
});
export function advancedAbility(classId,level,effects={},advancement=null){
 const entry=ascendantCatalog[classId];
 if(!entry||advancement?.id!==entry[0]||advancement.baseClassId!==classId||level<50)return null;
 const [advancedClassId,id,name,baseCost,powerMultiplier,cooldownTurns,tactical,description]=entry;
 return {id,name,advancedClassId,description,cooldownTurns,unlocked:true,minLevel:50,...techniqueMastery(level,ascendantRankLevels,baseCost,powerMultiplier,effects),tactical:{...tactical}};
}
