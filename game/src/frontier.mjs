import {randomUUID} from 'node:crypto';
const enemies=[
 ['frostveil_prowler','Frostveil Prowler',24,22,620,59,16,.13,410,155,'A pale predator stalking the mountain pass.'],
 ['rimebound_raider','Rimebound Raider',26,24,740,66,19,.08,460,175,'A raider clad in frost-rimed iron.'],
 ['glasswing_drake','Glasswing Drake',28,26,860,73,22,.14,510,195,'A crystalline drake with razor-edged wings.'],
 ['winterforged_sentinel','Winterforged Sentinel',30,28,1040,82,26,.06,570,220,'A rune-powered sentinel of the northern road.'],
 ['frostgate_regent','The Frostgate Regent',32,30,1450,94,31,.07,780,300,'The armored guardian of the sealed northern gate.']
].map(([id,name,level,minLevel,health,attack,defense,evasion,xp,gold,description],i)=>Object.freeze({id,name,level,minLevel,health,attack,defense,evasion,xp,gold,description,role:i===4?'guardian':'standard',artStatus:'premium'}));
export const frontierAreas=Object.freeze([Object.freeze({id:'frostveil_pass',mapMarker:1,name:'Frostveil Pass',minLevel:22,enemies:Object.freeze(enemies)})]);
export const frontierRewards=Object.freeze({glasswing_drake:Object.freeze({itemId:'frontier_glasswing_signet',name:'Glasswing Signet',slot:'ring',rarity:'epic',bonuses:Object.freeze({dexterity:4,intelligence:2})}),frostgate_regent:Object.freeze({itemId:'frontier_regent_bulwark',name:'Regent’s Bulwark',slot:'armor',rarity:'legendary',bonuses:Object.freeze({defense:10,vitality:3})})});
export function frontierSnapshot(db,characterId,priorComplete,encounter){
 const level=db.prepare('SELECT level FROM characters WHERE id=?').get(characterId)?.level??0;
 const wins=new Set(db.prepare("SELECT DISTINCT area_id,enemy_id FROM combat_encounters WHERE character_id=? AND status='victory' AND area_id IS NOT NULL").all(characterId).map(r=>`${r.area_id}:${r.enemy_id}`));
 let preceding=priorComplete;
 const areas=frontierAreas.map(a=>{
  const accessible=preceding&&level>=a.minLevel;
  const won=e=>wins.has(`${a.id}:${e.id}`),completed=a.enemies.filter(won).length,next=a.enemies.findIndex(e=>!won(e));
  const enemies=a.enemies.map((e,i)=>({...e,maxHealth:e.health,xpReward:e.xp,goldReward:e.gold,placeholderArt:e.artStatus==='placeholder',reward:frontierRewards[e.id]??null,status:!accessible?'locked':encounter?.status==='active'&&encounter.area_id===a.id&&encounter.enemy_id===e.id?'active':won(e)?'cleared':i===next&&level>=e.minLevel?'available':'locked'}));
  const status=!accessible?'locked':completed===a.enemies.length?'cleared':'available';
  const lockReason=!preceding?'Secure the Ashen Wilds and all preceding frontier areas first.':level<a.minLevel?`Reach level ${a.minLevel} to enter.`:null;
  preceding=accessible&&completed===a.enemies.length;
  return {...a,enemies,status,completed,total:a.enemies.length,lockReason};
 });
 return {name:'The Frostveil Marches',eligible:priorComplete&&level>=frontierAreas[0].minLevel,minLevel:frontierAreas[0].minLevel,priorComplete,areas,completed:areas.filter(a=>a.status==='cleared').length,total:areas.length};
}
export function grantFrontierReward(db,characterId,areaId,enemyId){
 const area=frontierAreas.find(a=>a.id===areaId&&a.enemies.some(e=>e.id===enemyId));const reward=area&&frontierRewards[enemyId];if(!reward)return null;
 if(db.prepare("SELECT 1 FROM combat_encounters WHERE character_id=? AND area_id=? AND enemy_id=? AND status='victory'").get(characterId,areaId,enemyId))return null;
 if(db.prepare('SELECT 1 FROM character_items WHERE character_id=? AND item_id=?').get(characterId,reward.itemId))return null;
 db.prepare('INSERT INTO character_items(id,character_id,item_id,item_name,slot,rarity,source,bonuses_json) VALUES (?,?,?,?,?,?,?,?)').run(randomUUID(),characterId,reward.itemId,reward.name,reward.slot,reward.rarity,'quest',JSON.stringify(reward.bonuses));return reward;
}
