import {gemTypes,grantLooseGems} from './gems.mjs';
export const vaultAreaId='gemstone_vault';
export const vaultTiers=Object.freeze([
 {tierId:'normal',label:'Normal',id:'vault_crystal_sentinel',name:'Crystal Sentinel',level:15,health:400,attack:32,defense:10,evasion:.06,xp:120,gold:80,dropRanks:[1,1]},
 {tierId:'hard',label:'Hard',id:'vault_geode_guardian',name:'Geode Guardian',level:32,health:1300,attack:90,defense:28,evasion:.09,xp:350,gold:200,dropRanks:[1,1,1,2]},
 {tierId:'elite',label:'Elite',id:'vault_prismatic_colossus',name:'Prismatic Colossus',level:48,health:3200,attack:150,defense:52,evasion:.11,xp:650,gold:350,dropRanks:[1,1,1,1,2,2]}
].map(t=>Object.freeze({...t,dropRanks:Object.freeze(t.dropRanks)})));
export const utcVaultDay=now=>new Date(now).toISOString().slice(0,10);
export function vaultSnapshot(db,characterId,now,eligible,encounter=null){
 const day=utcVaultDay(now),clears=db.prepare('SELECT tier_id,rewards_json FROM gemstone_vault_clears WHERE character_id=? AND utc_day=? ORDER BY rowid').all(characterId,day).map(r=>({tierId:r.tier_id,gems:JSON.parse(r.rewards_json)}));
 const limit=2,used=clears.length,remaining=Math.max(0,limit-used),claimed=remaining===0;
 return {day,resetAt:new Date(Date.parse(day+'T00:00:00Z')+86400000).toISOString(),eligible,limit,used,remaining,claimed,clears,clear:clears.at(-1)??null,tiers:vaultTiers.map(({id,tierId,label,name,level,health,xp,gold,dropRanks})=>({id,tierId,label,name,level,health,xp,gold,dropRanks,available:eligible&&!claimed&&encounter?.status!=='active'}))};
}
// Called only from the authoritative victory transaction. Completion UTC day owns the reward.
export function settleVaultVictory(db,characterId,encounter,now,rng){
 const tier=vaultTiers.find(t=>t.id===encounter.enemy_id);
 if(encounter.area_id!==vaultAreaId||!tier)throw new Error('Invalid vault provenance');
 const day=utcVaultDay(now);
 if(db.prepare('SELECT count(*) n FROM gemstone_vault_clears WHERE character_id=? AND utc_day=?').get(characterId,day).n>=2||db.prepare('SELECT 1 FROM gemstone_vault_clears WHERE encounter_id=?').get(encounter.id))return {day,tierId:tier.tierId,claimed:false,gems:[]};
 const drops=new Map();
 for(const stars of tier.dropRanks){const g=gemTypes[Math.min(gemTypes.length-1,Math.floor(rng()*gemTypes.length))];const key=g.id+':'+stars;const entry=drops.get(key)??{gemId:g.id,name:g.name,stars,quantity:0};entry.quantity++;drops.set(key,entry);}
 const gems=[];
 for(const g of drops.values()){
  const current=db.prepare('SELECT quantity FROM character_gems WHERE character_id=? AND gem_id=? AND stars=?').get(characterId,g.gemId,g.stars)?.quantity??0;
  const quantity=Math.min(g.quantity,1000000-current);if(quantity>0){grantLooseGems(db,characterId,g.gemId,g.stars,quantity);gems.push({...g,quantity});}
 }
 db.prepare('INSERT INTO gemstone_vault_clears(character_id,utc_day,encounter_id,tier_id,rewards_json) VALUES (?,?,?,?,?)').run(characterId,day,encounter.id,tier.tierId,JSON.stringify(gems));
 return {day,tierId:tier.tierId,claimed:true,gems};
}
