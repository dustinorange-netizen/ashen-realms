// Immutable earned-material schedule. Do not retroactively change these amounts.
export const demonTrialAreaId='demon_trials';
export const demonShardSchedule=Object.freeze({
 demon_ashmaw:Object.freeze({first:3,repeat:1}),
 demon_soulreaver:Object.freeze({first:4,repeat:1}),
 demon_bloodweaver:Object.freeze({first:5,repeat:2}),
 demon_iron_tyrant:Object.freeze({first:6,repeat:2}),
 demon_trial_sovereign:Object.freeze({first:10,repeat:3})
});
// Gold is settled only on successful new victories; historical shard earnings stay immutable.
export const demonReplayGold=Object.freeze({demon_ashmaw:1750,demon_soulreaver:1900,demon_bloodweaver:2050,demon_iron_tyrant:2200,demon_trial_sovereign:2400});
export function demonTrialRewards(db,characterId){
 const rows=db.prepare("SELECT enemy_id,COUNT(*) AS wins FROM combat_encounters WHERE character_id=? AND area_id=? AND status='victory' AND hunt_id IS NULL GROUP BY enemy_id").all(characterId,demonTrialAreaId);
 const earned=rows.reduce((sum,r)=>{const rule=demonShardSchedule[r.enemy_id];return sum+(rule&&r.wins>0?rule.first+(r.wins-1)*rule.repeat:0);},0);
 const ledgerExists=Boolean(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='equipment_star_debits'").get());
 const spent=ledgerExists?db.prepare('SELECT COALESCE(SUM(shards),0) AS spent FROM equipment_star_debits WHERE character_id=?').get(characterId).spent:0;
 if(spent>earned)throw new Error('Demon Shard ledger exceeds earned balance');
 return {materialId:'demon_shard',name:'Demon Shards',earned,spent,available:earned-spent,forgingAvailable:ledgerExists};
}
// Called before the current encounter is settled, inside its existing transaction.
export function demonTrialVictoryReward(db,characterId,encounter){
 if(encounter.area_id!==demonTrialAreaId||encounter.hunt_id!=null||encounter.status!=='active')return null;
 const rule=demonShardSchedule[encounter.enemy_id];if(!rule)return null;
 const replay=Boolean(db.prepare("SELECT 1 FROM combat_encounters WHERE character_id=? AND area_id=? AND enemy_id=? AND status='victory' AND hunt_id IS NULL LIMIT 1").get(characterId,demonTrialAreaId,encounter.enemy_id));
 return {materialId:'demon_shard',quantity:replay?rule.repeat:rule.first,replay};
}
