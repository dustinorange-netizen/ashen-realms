// One server-defined campaign route. Historical hunt victories never count.
export const routeNodes=Object.freeze([
  {id:1,enemyId:'ash_wolf',title:'The Blackened Treeline'},
  {id:2,enemyId:'mire_slime',title:'The Drowned Hollow'},
  {id:3,enemyId:'hollow_bandit',title:'Scavengers in the Ruins'},
  {id:4,enemyId:'thorn_stalker',title:'Briars and Bone'},
  {id:5,enemyId:'grave_warden',title:'The Forgotten Barrow'}
].map(Object.freeze));
export function createRoute(db){
  const wins=db.prepare("SELECT DISTINCT route_node FROM combat_encounters WHERE character_id=? AND status='victory' AND route_node IS NOT NULL");
  return function routeView(characterId,encounter){
    const cleared=new Set(wins.all(characterId).map(row=>row.route_node));
    const next=routeNodes.find(n=>!cleared.has(n.id))?.id??null;
    return {region:'The Ashen Wilds',area:'The Forsaken Path',completed:cleared.size,total:routeNodes.length,nextNode:next,
      nodes:routeNodes.map(n=>({...n,status:encounter?.status==='active'&&encounter.route_node===n.id?'active':cleared.has(n.id)?'cleared':n.id===next?'available':'locked'}))};
  };
}
