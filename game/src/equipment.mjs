import {maximumMana} from './progression.mjs';
import { randomUUID, createHash } from 'node:crypto';
import { authenticatedAccount } from './auth.mjs';

export const equipmentSlots = Object.freeze([
  Object.freeze({id:'weapon',name:'Weapon',icon:'⚔'}),
  Object.freeze({id:'helmet',name:'Helmet',icon:'⛑'}),
  Object.freeze({id:'armor',name:'Armor',icon:'🛡'}),
  Object.freeze({id:'boots',name:'Boots',icon:'🥾'}),
  Object.freeze({id:'ring',name:'Ring',icon:'💍'}),
  Object.freeze({id:'necklace',name:'Necklace',icon:'📿'})
]);

// The camp's six starter items are intentionally modest; stronger drops remain earned in play.
export const campStoreItems = Object.freeze([
  Object.freeze({id:'camp_iron_weapon',name:'Camp-Issued Iron Weapon',slot:'weapon',rarity:'common',price:75,
    bonuses:Object.freeze({weaponPower:2}),description:'A dependable, well-balanced weapon. Adds +2 damage to attacks and abilities.'}),
  Object.freeze({id:'camp_scout_helm',name:'Scout’s Reinforced Helm',slot:'helmet',rarity:'common',price:45,
    bonuses:Object.freeze({vitality:1}),description:'Simple head protection. Adds +1 Vitality and 10 maximum Health.'}),
  Object.freeze({id:'camp_padded_armor',name:'Wayfarer’s Padded Armor',slot:'armor',rarity:'common',price:85,
    bonuses:Object.freeze({defense:2}),description:'Layered travel armor. Reduces incoming damage by 2.'}),
  Object.freeze({id:'camp_trail_boots',name:'Pathrunner Boots',slot:'boots',rarity:'common',price:55,
    bonuses:Object.freeze({dexterity:1}),description:'Light boots for rough ground. Adds +1 Dexterity.'}),
  Object.freeze({id:'camp_silver_ring',name:'Wayfarer’s Silver Ring',slot:'ring',rarity:'common',price:65,
    bonuses:Object.freeze({dexterity:1}),description:'A simple silver band. Adds +1 Dexterity.'}),
  Object.freeze({id:'camp_amber_pendant',name:'Amber Focus Pendant',slot:'necklace',rarity:'common',price:70,
    bonuses:Object.freeze({intelligence:1}),description:'A warm amber charm. Adds +1 Intelligence and 2–3 maximum Mana, depending on class.'})
]);

const allowedBonusKeys = new Set(['strength','dexterity','intelligence','vitality','weaponPower','defense']);
const classResourceBases = Object.freeze({warrior:[9,3],mage:[5,12],ranger:[7,4],assassin:[6,3],necromancer:[7,11],paladin:[9,7]});
const slotBaseValues = Object.freeze({weapon:100,helmet:80,armor:120,boots:75,ring:90,necklace:90});
const rarityMultipliers = Object.freeze({common:1,uncommon:2,rare:4,epic:8,legendary:16,mythic:32});
const enhancementCostBases = Object.freeze({common:90,uncommon:120,rare:170,epic:240,legendary:320,mythic:430});
const uuidPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const sha=value=>createHash('sha256').update(value).digest('hex');
const exactKeys=(body,keys)=>body&&typeof body==='object'&&!Array.isArray(body)&&Object.keys(body).length===keys.length&&keys.every(k=>Object.hasOwn(body,k));
const stablePayload=body=>JSON.stringify(Object.fromEntries(Object.keys(body).sort().map(k=>[k,body[k]])));

export const blacksmithMaxLevel = 15;

function parseBonuses(value){
  let parsed={};try{parsed=typeof value==='string'?JSON.parse(value??'{}'):value??{};}catch{}
  const result={};for(const key of allowedBonusKeys){const n=parsed?.[key];if(Number.isFinite(n)&&n>=0&&n<=200)result[key]=n;}
  return result;
}
function enhancedName(name,level){return level>0?`+${level} ${name}`:name;}
function mergeBonuses(base,delta){
  const out={...parseBonuses(base)};
  for(const [key,value] of Object.entries(parseBonuses(delta)))out[key]=(out[key]??0)+value;
  return out;
}
function enhancementIncrement(slot,nextLevel){
  const bonusEveryFive=nextLevel%5===0?1:0;
  switch(slot){
    case 'weapon':return {weaponPower:1,...(bonusEveryFive?{strength:1}:{})};
    case 'helmet':return {vitality:1,...(bonusEveryFive?{intelligence:1}:{})};
    case 'armor':return {defense:1,...(bonusEveryFive?{vitality:1}:{})};
    case 'boots':return {dexterity:1,...(bonusEveryFive?{vitality:1}:{})};
    case 'ring':return {dexterity:1,...(bonusEveryFive?{vitality:1}:{})};
    case 'necklace':return {intelligence:1,...(bonusEveryFive?{vitality:1}:{})};
    default:return {};
  }
}
export function enhancementSuccessChance(nextLevel){
  return [0,1,.95,.90,.85,.80,.75,.70,.65,.60,.50,.45,.40,.25,.15,.10][nextLevel]??0;
}
export function enhancementCost(item){
  const level=item.enhancement_level??item.enhancementLevel??0;
  const nextLevel=level+1;
  const base=enhancementCostBases[item.rarity]??90;
  return Math.round(base*(1+((nextLevel-1)*0.8)+Math.max(0,nextLevel-2)*0.12*nextLevel));
}
export function enhancementOffer(item){
  const level=item.enhancement_level??item.enhancementLevel??0;
  if(level>=blacksmithMaxLevel)return {available:false,level,maxLevel:blacksmithMaxLevel,nextLevel:null,successChance:0,goldCost:0,increment:{}};
  const nextLevel=level+1;
  return {
    available:true,
    level,
    maxLevel:blacksmithMaxLevel,
    nextLevel,
    successChance:enhancementSuccessChance(nextLevel),
    goldCost:enhancementCost(item),
    increment:enhancementIncrement(item.slot,nextLevel)
  };
}
export function equipmentSaleQuote(item){
  const bonuses=parseBonuses(item.bonuses_json??item.bonuses);
  const score=Object.values(bonuses).reduce((sum,value)=>sum+value,0);
  const multiplier=rarityMultipliers[item.rarity]??1;
  const marketValue=Math.round(((slotBaseValues[item.slot]??60)+(score*12))*multiplier);
  const salePrice=Math.max(5,Math.floor(marketValue*.2));
  const repurchasePrice=Math.max(salePrice*4,Math.ceil(marketValue*2.5));
  return {marketValue,salePrice,repurchasePrice};
}
export function equipmentBonusesForCharacter(db,characterId){
  const rows=db.prepare(`SELECT i.bonuses_json FROM character_equipment e
    JOIN character_items i ON i.id=e.item_instance_id WHERE e.character_id=?`).all(characterId);
  const total={strength:0,dexterity:0,intelligence:0,vitality:0,weaponPower:0,defense:0};
  for(const row of rows){const b=parseBonuses(row.bonuses_json);for(const key of allowedBonusKeys)total[key]+=b[key]??0;}
  return total;
}
function itemView(row,equippedIds){
  const bonuses=parseBonuses(row.bonuses_json);
  const quote=equipmentSaleQuote({...row,bonuses});
  const enhancementLevel=row.enhancement_level??0;
  return {instanceId:row.id,itemId:row.item_id,name:enhancedName(row.item_name,enhancementLevel),baseName:row.item_name,slot:row.slot,rarity:row.rarity,source:row.source,
    bonuses,equipped:equippedIds.has(row.id),salePrice:quote.salePrice,repurchasePrice:quote.repurchasePrice,acquiredAt:row.acquired_at,
    enhancementLevel,enhancement:enhancementOffer({...row,bonuses,enhancement_level:enhancementLevel})};
}
export function equipmentSnapshot(db,characterId){
  const rows=db.prepare('SELECT id,item_id,item_name,slot,rarity,source,bonuses_json,enhancement_level,acquired_at FROM character_items WHERE character_id=? ORDER BY acquired_at DESC,id').all(characterId);
  const equippedRows=db.prepare(`SELECT e.slot,e.item_instance_id FROM character_equipment e WHERE e.character_id=?`).all(characterId);
  const equippedIds=new Set(equippedRows.map(x=>x.item_instance_id));
  const bySlot=new Map(equippedRows.map(x=>[x.slot,x.item_instance_id]));
  const inventory=rows.map(r=>itemView(r,equippedIds));
  const byId=new Map(inventory.map(x=>[x.instanceId,x]));
  const equipped=equipmentSlots.map(slot=>({slot:slot.id,name:slot.name,icon:slot.icon,item:byId.get(bySlot.get(slot.id))??null}));
  const ownedStoreIds=new Set(rows.filter(x=>x.source==='camp_store').map(x=>x.item_id));
  const shop=campStoreItems.map(item=>({...item,bonuses:{...item.bonuses},owned:ownedStoreIds.has(item.id),enhancementLevel:0}));
  const buyback=db.prepare(`SELECT id,item_id,item_name,slot,rarity,source,bonuses_json,enhancement_level,sale_price,repurchase_price,sold_at
    FROM equipment_buyback WHERE character_id=? ORDER BY sold_at DESC,id DESC LIMIT 20`).all(characterId)
    .map(row=>({buybackId:row.id,itemId:row.item_id,name:enhancedName(row.item_name,row.enhancement_level??0),baseName:row.item_name,slot:row.slot,rarity:row.rarity,source:row.source,
      bonuses:parseBonuses(row.bonuses_json),enhancementLevel:row.enhancement_level??0,salePrice:row.sale_price,repurchasePrice:row.repurchase_price,soldAt:row.sold_at}));
  return {slots:equipmentSlots,shop,inventory,equipped,buyback,bonuses:equipmentBonusesForCharacter(db,characterId),
    shopPolicy:'Six common starter items are available at camp. Stronger gear is earned through adventure rewards.',
    blacksmithPolicy:'Enhancements cost Gold, never destroy gear, and keep their upgrades when sold or repurchased.',
    blacksmith:{maxLevel:blacksmithMaxLevel}};
}
function applyResourceCaps(db,characterId,oldBonuses,newBonuses){
  const updated=db.prepare('SELECT class_id,level,health,mana FROM characters WHERE id=?').get(characterId);
  const base=classResourceBases[updated.class_id]??[6,3];
  const oldMaxHealth=50+(base[0]+(updated.level-1)*2+(oldBonuses.vitality??0))*10;
  const newMaxHealth=50+(base[0]+(updated.level-1)*2+(newBonuses.vitality??0))*10;
  const oldMaxMana=maximumMana(updated.class_id,updated.level,oldBonuses.intelligence??0);
  const newMaxMana=maximumMana(updated.class_id,updated.level,newBonuses.intelligence??0);
  db.prepare('UPDATE characters SET health=?,mana=? WHERE id=?').run(Math.min(updated.health,newMaxHealth),Math.min(updated.mana,oldMaxMana,newMaxMana),characterId);
  return {health:newMaxHealth,healthBefore:oldMaxHealth,mana:newMaxMana,manaBefore:oldMaxMana};
}

export function createEquipment(db,{clock=Date.now,rng=Math.random}={}){
  const readCharacter=db.prepare('SELECT id,gold FROM characters WHERE id=? AND account_id=?');
  const readItem=db.prepare('SELECT id,item_id,item_name,slot,rarity,source,bonuses_json,enhancement_level,acquired_at FROM character_items WHERE id=? AND character_id=?');
  const readEquipped=db.prepare('SELECT item_instance_id FROM character_equipment WHERE character_id=? AND slot=?');
  const readBuyback=db.prepare('SELECT id,item_id,item_name,slot,rarity,source,bonuses_json,enhancement_level,sale_price,repurchase_price FROM equipment_buyback WHERE id=? AND character_id=?');
  const active=db.prepare("SELECT 1 FROM combat_encounters WHERE character_id=? AND status='active'");
  const saveReceipt=db.prepare(`INSERT INTO equipment_request_receipts(request_id,account_id,payload_hash,status_code,response_json) VALUES (?,?,?,?,?)`);
  const findReceipt=db.prepare('SELECT account_id,payload_hash,status_code,response_json FROM equipment_request_receipts WHERE request_id=?');
  const jsonError=(json,error,status,extra={})=>json({error,...extra},status);
  const begin=()=>db.exec('BEGIN IMMEDIATE');
  const rollback=()=>{try{db.exec('ROLLBACK');}catch{}};
  const finish=(json,account,body,status,payload)=>{
    saveReceipt.run(body.requestId,account.id,sha(stablePayload(body)),status,JSON.stringify(payload));db.exec('COMMIT');return json(payload,status);
  };
  const prior=(json,account,body)=>{
    const row=findReceipt.get(body.requestId);if(!row)return null;
    if(row.account_id!==account.id||row.payload_hash!==sha(stablePayload(body)))return jsonError(json,'request_id_conflict',409);
    return json(JSON.parse(row.response_json),row.status_code);
  };
  return async function equipment(request,path,json){
    const url=new URL(request.url);
    if(path==='/api/equipment'){
      if(request.method!=='GET')return jsonError(json,'method_not_allowed',405);
      const account=authenticatedAccount(db,request,clock);if(!account)return jsonError(json,'not_authenticated',401);
      const characterId=url.searchParams.get('characterId')??'';
      if(!uuidPattern.test(characterId))return jsonError(json,'invalid_character',400);
      if(!readCharacter.get(characterId,account.id))return jsonError(json,'not_found',404);
      return json({equipment:equipmentSnapshot(db,characterId)});
    }
    const routes=new Set(['/api/equipment/buy','/api/equipment/equip','/api/equipment/unequip','/api/equipment/sell','/api/equipment/repurchase','/api/equipment/enhance']);
    if(!routes.has(path))return jsonError(json,'not_found',404);
    if(request.method!=='POST')return jsonError(json,'method_not_allowed',405);
    if(request.headers.get('origin')!==url.origin)return jsonError(json,'invalid_origin',403);
    if(request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')return jsonError(json,'invalid_content_type',415);
    const raw=await request.text();if(Buffer.byteLength(raw)>2048)return jsonError(json,'body_too_large',413);
    let body;try{body=JSON.parse(raw);}catch{return jsonError(json,'invalid_json',400);}
    const isBuy=path.endsWith('/buy'),isUnequip=path.endsWith('/unequip'),isSell=path.endsWith('/sell'),isRepurchase=path.endsWith('/repurchase'),isEnhance=path.endsWith('/enhance');
    const expected=isBuy?['characterId','itemId','requestId']:isUnequip?['characterId','slot','requestId']:
      isSell?['characterId','itemInstanceId','requestId']:isRepurchase?['characterId','buybackId','requestId']:['characterId','itemInstanceId','requestId'];
    if(!exactKeys(body,expected)||typeof body.characterId!=='string'||!uuidPattern.test(body.characterId)||
      (isUnequip?!equipmentSlots.some(slot=>slot.id===body.slot):
        typeof body[isBuy?'itemId':isRepurchase?'buybackId':'itemInstanceId']!=='string'||body[isBuy?'itemId':isRepurchase?'buybackId':'itemInstanceId'].length>100)||
      typeof body.requestId!=='string'||!uuidPattern.test(body.requestId))return jsonError(json,'invalid_input',400);
    const account=authenticatedAccount(db,request,clock);if(!account)return jsonError(json,'not_authenticated',401);
    if(!readCharacter.get(body.characterId,account.id))return jsonError(json,'not_found',404);
    begin();
    try{
      const duplicate=prior(json,account,body);if(duplicate){db.exec('ROLLBACK');return duplicate;}
      const character=readCharacter.get(body.characterId,account.id);if(!character){rollback();return jsonError(json,'not_found',404);}
      if(active.get(character.id)){rollback();return jsonError(json,'encounter_active',409);}
      let payload;
      if(isBuy){
        const item=campStoreItems.find(x=>x.id===body.itemId);if(!item){rollback();return jsonError(json,'item_unavailable',404);}
        if(db.prepare("SELECT 1 FROM character_items WHERE character_id=? AND item_id=? AND source='camp_store'").get(character.id,item.id)){
          rollback();return jsonError(json,'already_owned',409);
        }
        if(character.gold<item.price){rollback();return json({error:'insufficient_gold',requiredGold:item.price,currentGold:character.gold},409);}
        db.prepare('UPDATE characters SET gold=gold-? WHERE id=?').run(item.price,character.id);
        db.prepare(`INSERT INTO character_items(id,character_id,item_id,item_name,slot,rarity,source,bonuses_json,enhancement_level)
          VALUES (?,?,?,?,?,?,?,?,0)`).run(randomUUID(),character.id,item.id,item.name,item.slot,item.rarity,'camp_store',JSON.stringify(item.bonuses));
        payload={ok:true,action:'purchased',itemId:item.id,goldSpent:item.price,equipment:equipmentSnapshot(db,character.id)};
      }else if(isRepurchase){
        const item=readBuyback.get(body.buybackId,character.id);if(!item){rollback();return jsonError(json,'buyback_not_found',404);}
        if(character.gold<item.repurchase_price){rollback();return json({error:'insufficient_gold',requiredGold:item.repurchase_price,currentGold:character.gold},409);}
        db.prepare('UPDATE characters SET gold=gold-? WHERE id=?').run(item.repurchase_price,character.id);
        const itemInstanceId=randomUUID();
        db.prepare(`INSERT INTO character_items(id,character_id,item_id,item_name,slot,rarity,source,bonuses_json,enhancement_level)
          VALUES (?,?,?,?,?,?,?,?,?)`).run(itemInstanceId,character.id,item.item_id,item.item_name,item.slot,item.rarity,item.source,item.bonuses_json,item.enhancement_level??0);
        db.prepare('DELETE FROM equipment_buyback WHERE id=? AND character_id=?').run(item.id,character.id);
        payload={ok:true,action:'repurchased',itemInstanceId,itemId:item.item_id,goldSpent:item.repurchase_price,equipment:equipmentSnapshot(db,character.id)};
      }else if(isSell){
        const item=readItem.get(body.itemInstanceId,character.id);if(!item){rollback();return jsonError(json,'item_not_owned',404);}
        const quote=equipmentSaleQuote(item);
        const oldBonuses=equipmentBonusesForCharacter(db,character.id);
        const equipped=Boolean(db.prepare('SELECT 1 AS present FROM character_equipment WHERE character_id=? AND item_instance_id=?').get(character.id,item.id));
        if(equipped){rollback();return jsonError(json,'item_equipped',409);}
        db.prepare(`INSERT INTO equipment_buyback(id,character_id,item_id,item_name,slot,rarity,source,bonuses_json,enhancement_level,sale_price,repurchase_price)
          VALUES (?,?,?,?,?,?,?,?,?,?,?)`).run(randomUUID(),character.id,item.item_id,item.item_name,item.slot,item.rarity,item.source,item.bonuses_json,item.enhancement_level??0,quote.salePrice,quote.repurchasePrice);
        db.prepare('DELETE FROM character_items WHERE id=? AND character_id=?').run(item.id,character.id);
        db.prepare('UPDATE characters SET gold=gold+? WHERE id=?').run(quote.salePrice,character.id);
        const newBonuses=equipmentBonusesForCharacter(db,character.id);
        const resourceCaps=applyResourceCaps(db,character.id,oldBonuses,newBonuses);
        payload={ok:true,action:'sold',itemId:item.item_id,itemName:enhancedName(item.item_name,item.enhancement_level??0),wasEquipped:equipped,goldEarned:quote.salePrice,
          buybackPrice:quote.repurchasePrice,equipment:equipmentSnapshot(db,character.id),resourceCaps};
      }else if(isEnhance){
        const item=readItem.get(body.itemInstanceId,character.id);if(!item){rollback();return jsonError(json,'item_not_owned',404);}
        const offer=enhancementOffer(item);
        if(!offer.available){rollback();return jsonError(json,'max_enhancement',409);}
        if(character.gold<offer.goldCost){rollback();return json({error:'insufficient_gold',requiredGold:offer.goldCost,currentGold:character.gold},409);}
        const oldBonuses=equipmentBonusesForCharacter(db,character.id);
        db.prepare('UPDATE characters SET gold=gold-? WHERE id=?').run(offer.goldCost,character.id);
        const success=Number(rng())<offer.successChance;
        let level=item.enhancement_level??0;
        let applied={};
        if(success){
          level=offer.nextLevel;
          applied=offer.increment;
          const updatedBonuses=mergeBonuses(item.bonuses_json,applied);
          db.prepare('UPDATE character_items SET bonuses_json=?,enhancement_level=? WHERE id=? AND character_id=?')
            .run(JSON.stringify(updatedBonuses),level,item.id,character.id);
        }
        const newBonuses=equipmentBonusesForCharacter(db,character.id);
        const resourceCaps=applyResourceCaps(db,character.id,oldBonuses,newBonuses);
        payload={ok:true,action:'enhanced',success,itemInstanceId:item.id,itemId:item.item_id,itemName:enhancedName(item.item_name,level),
          enhancementLevel:level,targetLevel:offer.nextLevel,goldSpent:offer.goldCost,successChance:offer.successChance,increment:applied,
          equipment:equipmentSnapshot(db,character.id),resourceCaps};
      }else if(!isUnequip){
        const item=readItem.get(body.itemInstanceId,character.id);if(!item){rollback();return jsonError(json,'item_not_owned',404);}
        const oldBonuses=equipmentBonusesForCharacter(db,character.id);
        db.prepare(`INSERT INTO character_equipment(character_id,slot,item_instance_id) VALUES (?,?,?)
          ON CONFLICT(character_id,slot) DO UPDATE SET item_instance_id=excluded.item_instance_id,equipped_at=CURRENT_TIMESTAMP`)
          .run(character.id,item.slot,item.id);
        const newBonuses=equipmentBonusesForCharacter(db,character.id);
        const resourceCaps=applyResourceCaps(db,character.id,oldBonuses,newBonuses);
        payload={ok:true,action:'equipped',itemInstanceId:item.id,slot:item.slot,equipment:equipmentSnapshot(db,character.id),resourceCaps};
      }else{
        if(!readEquipped.get(character.id,body.slot)){rollback();return jsonError(json,'slot_empty',409);}
        const oldBonuses=equipmentBonusesForCharacter(db,character.id);
        db.prepare('DELETE FROM character_equipment WHERE character_id=? AND slot=?').run(character.id,body.slot);
        const newBonuses=equipmentBonusesForCharacter(db,character.id);
        const resourceCaps=applyResourceCaps(db,character.id,oldBonuses,newBonuses);
        payload={ok:true,action:'unequipped',slot:body.slot,equipment:equipmentSnapshot(db,character.id),resourceCaps};
      }
      return finish(json,account,body,200,payload);
    }catch(error){rollback();throw error;}
  };
}
