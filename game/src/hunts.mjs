import { expandedAreas } from './expanded-areas.mjs';

const definitions = [
  {id:'contract_briarhorn_stag',areaId:'blackened_treeline',enemyId:'briarhorn_stag',title:'The Antlered Menace',brief:'Track the corrupted stag through the scorched woods.'},
  {id:'contract_drowned_revenant',areaId:'drowned_hollow',enemyId:'drowned_revenant',title:'The Sunken Oath',brief:'Put the drowned warrior back beneath the water.'},
  {id:'contract_ironbound_marauder',areaId:'fallen_ruins',enemyId:'ironbound_marauder',title:'Iron on the Loose',brief:'Bring down the marauder stripping the old ruins.'},
  {id:'contract_bramble_gnasher',areaId:'briars_and_bone',enemyId:'bramble_gnasher',title:'A Mouth Full of Thorns',brief:'Hunt the beast tearing through the briar paths.'},
  {id:'contract_bonebound_archer',areaId:'forgotten_barrow',enemyId:'bonebound_archer',title:'The Barrow Marksman',brief:'Silence the archer guarding the forgotten dead.'}
];

export const huntContracts = Object.freeze(definitions.map(definition=>{
  const area=expandedAreas.find(candidate=>candidate.id===definition.areaId);
  const enemy=area?.enemies.find(candidate=>candidate.id===definition.enemyId);
  if(!area||!enemy)throw new Error(`Invalid Hunt Contract: ${definition.id}`);
  return Object.freeze({...definition,enemy});
}));

export const huntDifficulties=Object.freeze(['normal','hard','elite']);
export function scaledHuntEnemy(contract,heroLevel,difficulty='normal'){
 if(!huntDifficulties.includes(difficulty))throw new Error('Invalid hunt difficulty');
 const base=contract.enemy,level=Math.max(base.level,Math.min(100,Math.max(1,heroLevel)+({normal:-5,hard:0,elite:5}[difficulty])));
 if(level===base.level)return {...base};
 const multiplier={normal:1,hard:1.10,elite:1.25}[difficulty];
 // Preserve identity, evasion and native low-level encounters. Use absolute target-level curves rather than multiplying starter stats exponentially.
 // Ramp up farming rewards between hero levels 20 and 60; preserve starter rewards.
 const hero=Math.max(1,Math.min(100,heroLevel)),ramp=Math.max(0,Math.min(1,(hero-20)/40));
 const oldGold=10+7*level;
 // At full ramp normal victories cover two same-level health potions plus 4 gold per hero level.
 const sustainableGold=90+20*hero;
 // Early-game supplement: rise from level 6 to 20, hold through 30,
 // then taper into the established late-game reward curve by level 60.
 const early=Math.max(0,Math.min(1,(hero-6)/14,(60-hero)/30));
 const xp=Math.round((30+(26+44*ramp)*level)*multiplier*(1+0.8*early));
 const gold=Math.round((oldGold+ramp*Math.max(0,sustainableGold-oldGold))*multiplier*(1+0.65*early));
 return {...base,level,health:Math.max(base.health,Math.round((80+.8*level*level)*multiplier)),attack:Math.max(base.attack,Math.round((10+2.4*level)*multiplier)),defense:Math.max(base.defense,Math.round(.85*level)),xp:Math.max(base.xp,xp),gold:Math.max(base.gold,gold)};
}
export function huntSnapshot(expanded,encounter=null,heroLevel=1){
  return huntContracts.map(contract=>{
    const area=expanded.areas.find(candidate=>candidate.id===contract.areaId);
    const active=encounter?.status==='active'&&encounter.hunt_id===contract.id;
    const tiers=huntDifficulties.map(id=>{const e=scaledHuntEnemy(contract,heroLevel,id);return {id,level:e.level,maxHealth:e.health,xpReward:e.xp,goldReward:e.gold};});
    const normal=tiers[0];
    return {
      tiers,
      id:contract.id,title:contract.title,brief:contract.brief,
      areaId:contract.areaId,regionName:area?.name??contract.areaId,
      enemyId:contract.enemyId,name:contract.enemy.name,description:contract.enemy.description,
      level:normal.level,maxHealth:normal.maxHealth,
      xpReward:normal.xpReward,goldReward:normal.goldReward,
      status:active?'active':area&&area.status!=='locked'?'available':'locked',
      artStatus:contract.enemy.artStatus,placeholderArt:contract.enemy.artStatus==='placeholder'
    };
  });
}
