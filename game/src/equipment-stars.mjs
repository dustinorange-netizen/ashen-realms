import {demonTrialRewards} from './demon-trials.mjs';
export const equipmentStarCosts=Object.freeze([5,10,18,28,40]);
export const equipmentStarMax=equipmentStarCosts.length;
const increments=Object.freeze({weapon:{weaponPower:3,strength:2},helmet:{vitality:3,intelligence:2},armor:{defense:3,vitality:2},boots:{dexterity:3,vitality:2},ring:{strength:2,dexterity:2},necklace:{intelligence:3,vitality:2}});
export function equipmentStarBonus(slot,rank=0){
 if(!Number.isInteger(rank)||rank<0||rank>equipmentStarMax)throw new Error('Invalid equipment star rank');
 if(!rank)return {};
 return Object.fromEntries(Object.entries(increments[slot]??{}).map(([k,v])=>[k,v*rank]));
}
export function addEquipmentStarBonuses(bonuses,slot,rank=0){const out={...bonuses};for(const [k,v] of Object.entries(equipmentStarBonus(slot,rank)))out[k]=(out[k]??0)+v;return out;}
export function equipmentStarOffer(row){const rank=row.ascension_stars??0;const eligible=Object.hasOwn(increments,row.slot);return {rank,maxRank:equipmentStarMax,available:eligible&&rank<equipmentStarMax,nextRank:eligible&&rank<equipmentStarMax?rank+1:null,shardCost:eligible?equipmentStarCosts[rank]??0:0,increment:eligible&&rank<equipmentStarMax?equipmentStarBonus(row.slot,1):{}};}
// Caller must hold BEGIN IMMEDIATE and commit the equipment receipt in the same transaction.
export function spendEquipmentStar(db,characterId,itemId,expectedRank,requestId){
 if(!db.isTransaction)throw new Error('Equipment star upgrade requires transaction');
 const existing=db.prepare('SELECT * FROM equipment_star_debits WHERE request_id=?').get(requestId);
 if(existing)return {error:'request_id_conflict',status:409};
 if(db.prepare("SELECT 1 FROM combat_encounters WHERE character_id=? AND status='active'").get(characterId))return {error:'encounter_active',status:409};
 const item=db.prepare('SELECT * FROM character_items WHERE id=? AND character_id=?').get(itemId,characterId);
 if(!item)return {error:'item_not_owned',status:404};
 const offer=equipmentStarOffer(item);
 if(offer.rank!==expectedRank)return {error:'stale_star_rank',status:409};
 if(!offer.available)return {error:'max_equipment_stars',status:409};
 const balance=demonTrialRewards(db,characterId);
 if(!balance.forgingAvailable||balance.available<offer.shardCost)return {error:'insufficient_demon_shards',status:409};
 const update=db.prepare('UPDATE character_items SET ascension_stars=? WHERE id=? AND character_id=? AND ascension_stars=?').run(offer.nextRank,itemId,characterId,expectedRank);
 if(update.changes!==1)throw new Error('Equipment star update conflict');
 db.prepare('INSERT INTO equipment_star_debits(request_id,character_id,item_instance_id,from_rank,to_rank,shards) VALUES(?,?,?,?,?,?)').run(requestId,characterId,itemId,expectedRank,offer.nextRank,offer.shardCost);
 return {rank:offer.nextRank,shardsSpent:offer.shardCost,itemInstanceId:itemId,increment:offer.increment};
}
