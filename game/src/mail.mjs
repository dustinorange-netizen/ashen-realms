import {potionTypes,potionQuantity,potionStockLimit} from './consumables.mjs';
export function dailyMailSnapshot(db,characterId,now){
 const day=new Date(now).toISOString().slice(0,10),claimed=!!db.prepare('SELECT 1 FROM daily_potion_mail_claims WHERE character_id=? AND utc_day=?').get(characterId,day);
 return {day,resetAt:new Date(Date.parse(day+'T00:00:00Z')+86400000).toISOString(),unread:claimed?0:1,claimed,canClaim:!claimed&&potionTypes.every(id=>potionQuantity(db,characterId,id)<potionStockLimit),attachments:potionTypes.map(id=>({id,quantity:1}))};
}
// Called in the same immediate transaction as the authenticated request receipt.
export function claimDailyMail(db,characterId,day,now){
 const state=dailyMailSnapshot(db,characterId,now);
 if(day!==state.day)return 'mail_day_changed';if(state.claimed)return 'mail_already_claimed';if(!state.canClaim)return 'potion_stock_limit';
 db.prepare('INSERT INTO daily_potion_mail_claims VALUES (?,?,?)').run(characterId,day,new Date(now).toISOString());
 for(const id of potionTypes)db.prepare('INSERT INTO character_consumables(character_id,potion_id,quantity) VALUES (?,?,1) ON CONFLICT(character_id,potion_id) DO UPDATE SET quantity=quantity+1').run(characterId,id);
 return null;
}
