export const potionTypes=Object.freeze(['health','mana']);
export const potionLimit=2;
export const potionStockLimit=99;
export function potionOffer(character,id,max){
 const health=id==='health';
 return {id,name:health?'Health Potion':'Mana Potion',goldCost:(health?45:35)+character.level*(health?8:6),restoreAmount:Math.ceil(max[id]*.25)};
}
export function potionQuantity(db,characterId,id){return db.prepare('SELECT quantity FROM character_consumables WHERE character_id=? AND potion_id=?').get(characterId,id)?.quantity??0;}
export function potionUsed(db,encounterId){return encounterId?db.prepare('SELECT used FROM encounter_potion_usage WHERE encounter_id=?').get(encounterId)?.used??0:0;}
export function potionSnapshot(db,character,max,encounter){
 const used=encounter?.status==='active'?potionUsed(db,encounter.id):0;
 return {limit:potionLimit,used,remaining:potionLimit-used,stockLimit:potionStockLimit,items:potionTypes.map(id=>({...potionOffer(character,id,max),quantity:potionQuantity(db,character.id,id)}))};
}
