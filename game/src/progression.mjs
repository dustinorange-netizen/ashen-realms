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
export function classAbility(classId,level){
 const [id,name,description,baseCost]=abilities[classId];
 const rank=rankLevels.filter(n=>level>=n).length;
 return {id,name,description,rank,maxRank:rankLevels.length,nextRankLevel:rankLevels[rank]??null,
   manaCost:baseCost+Math.floor(Math.max(0,level-1)/2)+2*(rank-1),powerBonusPercent:4*(rank-1)};
}
