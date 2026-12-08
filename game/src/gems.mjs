// Loose-gem foundation. Only trusted server reward code may grant gems.
export const gemTypes=Object.freeze([
 ['ember_ruby','Ember Ruby','Weapon Power','weapon'],['ward_jade','Ward Jade','Defense','armor'],
 ['frost_sapphire','Frost Sapphire','Intelligence','helmet'],['vital_amethyst','Vital Amethyst','Vitality','necklace'],
 ['war_topaz','War Topaz','Strength','ring'],['swift_amber','Swift Amber','Dexterity','boots']
].map(([id,name,stat,plannedSlot])=>Object.freeze({id,name,stat,plannedSlot})));
export const maxGemStars=5;
export const fusionQuantity=3;
const gemStatKeys=Object.freeze({ember_ruby:'weaponPower',ward_jade:'defense',frost_sapphire:'intelligence',vital_amethyst:'vitality',war_topaz:'strength',swift_amber:'dexterity'});
export function gemBonus(id,stars){
 if(!valid(id,stars))return null;
 const type=gemTypes.find(g=>g.id===id);
 const stat=gemStatKeys[id];
 const amount=(stat==='weaponPower'||stat==='defense'?[2,4,7,11,16]:[2,4,6,8,10])[stars-1];
 return {...type,stat,statLabel:type.stat,amount,stars};
}
export function consumeLooseGem(db,characterId,gemId,stars){
 if(!valid(gemId,stars))return false;
 const row=db.prepare('SELECT quantity FROM character_gems WHERE character_id=? AND gem_id=? AND stars=?').get(characterId,gemId,stars);
 if(!row)return false;
 if(row.quantity===1)db.prepare('DELETE FROM character_gems WHERE character_id=? AND gem_id=? AND stars=?').run(characterId,gemId,stars);
 else db.prepare('UPDATE character_gems SET quantity=quantity-1 WHERE character_id=? AND gem_id=? AND stars=?').run(characterId,gemId,stars);
 return true;
}
const valid=(id,stars)=>gemTypes.some(g=>g.id===id)&&Number.isInteger(stars)&&stars>=1&&stars<=maxGemStars;
export function gemInventory(db,characterId){
 const rows=db.prepare('SELECT gem_id,stars,quantity FROM character_gems WHERE character_id=? ORDER BY gem_id,stars').all(characterId);
 return {types:gemTypes.map(g=>({...g,bonusesByRank:Array.from({length:maxGemStars},(_,i)=>gemBonus(g.id,i+1).amount)})),maxStars:maxGemStars,fusionQuantity,items:rows.map(r=>({gemId:r.gem_id,stars:r.stars,quantity:r.quantity,canFuse:r.stars<maxGemStars&&r.quantity>=fusionQuantity})),rewardSourceAvailable:true,rankedSocketingAvailable:true};
}
// Must run inside a server-owned transaction; no public grant endpoint.
export function grantLooseGems(db,characterId,gemId,stars,quantity=1){
 if(!valid(gemId,stars)||!Number.isInteger(quantity)||quantity<1||quantity>1000000)throw new Error('Invalid gem grant');
 db.prepare(`INSERT INTO character_gems(character_id,gem_id,stars,quantity) VALUES (?,?,?,?)
 ON CONFLICT(character_id,gem_id,stars) DO UPDATE SET quantity=quantity+excluded.quantity`).run(characterId,gemId,stars,quantity);
}
// Caller holds BEGIN IMMEDIATE and rolls back on rejection/exception.
export function fuseLooseGems(db,characterId,gemId,stars){
 if(!valid(gemId,stars))return {error:'invalid_gem',status:400};
 if(stars===maxGemStars)return {error:'gem_max_rank',status:409};
 const input=db.prepare('SELECT quantity FROM character_gems WHERE character_id=? AND gem_id=? AND stars=?').get(characterId,gemId,stars);
 if(!input||input.quantity<fusionQuantity)return {error:'insufficient_gems',status:409};
 const output=db.prepare('SELECT quantity FROM character_gems WHERE character_id=? AND gem_id=? AND stars=?').get(characterId,gemId,stars+1);
 if(output?.quantity>=1000000)return {error:'gem_stock_limit',status:409};
 if(input.quantity===fusionQuantity)db.prepare('DELETE FROM character_gems WHERE character_id=? AND gem_id=? AND stars=?').run(characterId,gemId,stars);
 else db.prepare('UPDATE character_gems SET quantity=quantity-? WHERE character_id=? AND gem_id=? AND stars=?').run(fusionQuantity,characterId,gemId,stars);
 grantLooseGems(db,characterId,gemId,stars+1);
 return {gemId,stars:stars+1,consumed:fusionQuantity,quantity:1};
}
