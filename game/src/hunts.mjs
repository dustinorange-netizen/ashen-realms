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

export function huntSnapshot(expanded,encounter=null){
  return huntContracts.map(contract=>{
    const area=expanded.areas.find(candidate=>candidate.id===contract.areaId);
    const active=encounter?.status==='active'&&encounter.hunt_id===contract.id;
    return {
      id:contract.id,title:contract.title,brief:contract.brief,
      areaId:contract.areaId,regionName:area?.name??contract.areaId,
      enemyId:contract.enemyId,name:contract.enemy.name,description:contract.enemy.description,
      level:contract.enemy.level,maxHealth:contract.enemy.health,
      xpReward:contract.enemy.xp,goldReward:contract.enemy.gold,
      status:active?'active':area&&area.status!=='locked'?'available':'locked',
      artStatus:contract.enemy.artStatus,placeholderArt:contract.enemy.artStatus==='placeholder'
    };
  });
}
