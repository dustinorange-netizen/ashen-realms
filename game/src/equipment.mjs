import {equipmentStarOffer,addEquipmentStarBonuses,spendEquipmentStar} from './equipment-stars.mjs';
import {demonTrialRewards} from './demon-trials.mjs';
import {gemInventory,fuseLooseGems,gemTypes,gemBonus,consumeLooseGem,grantLooseGems} from './gems.mjs';
import {characterView} from './characters.mjs';
import {earnedAdvancement} from './ascension.mjs';
import {equippedTitleForCharacter} from './journal.mjs';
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
  // Preserve starter ranks; compress only the marginal price growth above +3.
  // Success odds, bonuses and transfer rarity accounting remain unchanged.
  const originalMultiplier=1+((nextLevel-1)*0.8)+Math.max(0,nextLevel-2)*0.12*nextLevel;
  const starterMultiplier=2.96; // original +3 multiplier
  const multiplier=nextLevel<=3?originalMultiplier:starterMultiplier+(originalMultiplier-starterMultiplier)*0.30;
  return Math.round(base*multiplier);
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
// Transfer moves the enhancement rank, not item identity, native bonuses or gems.
function rankDelta(slot,level){
  let delta={};for(let n=1;n<=level;n++)delta=mergeBonuses(delta,enhancementIncrement(slot,n));return delta;
}
function nativeBonuses(item){
  const bonuses=parseBonuses(item.bonuses_json);
  for(const [key,value] of Object.entries(rankDelta(item.slot,item.enhancement_level))){
    if((bonuses[key]??0)<value)return null;
    bonuses[key]-=value;if(bonuses[key]===0)delete bonuses[key];
  }
  return bonuses;
}
function expectedEnhancementInvestment(rarity,level){
  let cost=0;for(let n=0;n<level;n++)cost+=enhancementCost({rarity,enhancement_level:n})/enhancementSuccessChance(n+1);return cost;
}
function transferPlan(source,target,equippedId){
  if(!source||!target)return {error:'item_not_owned',status:404};
  if(source.id===target.id||source.slot!==target.slot)return {error:'transfer_slot',status:400};
  const rank=source.enhancement_level,previousRank=target.enhancement_level;
  if(!Number.isInteger(rank)||rank<1||rank>blacksmithMaxLevel||!Number.isInteger(previousRank)||previousRank<0||previousRank>=rank)return {error:'transfer_rank',status:409};
  const sourceBase=nativeBonuses(source),targetBase=nativeBonuses(target);
  if(!sourceBase||!targetBase)return {error:'transfer_invalid_bonuses',status:409};
  const targetBonuses=mergeBonuses(targetBase,rankDelta(target.slot,rank));
  if(Object.values(targetBonuses).some(v=>v>200))return {error:'transfer_invalid_bonuses',status:409};
  // Charge a modest rank fee plus any difference in expected rarity investment.
  // This prevents bypassing expensive high-rarity enhancement through common items.
  const rankFee=15*rank*rank;
  const rarityFee=Math.max(0,Math.ceil(expectedEnhancementInvestment(target.rarity,rank)-expectedEnhancementInvestment(target.rarity,previousRank)-expectedEnhancementInvestment(source.rarity,rank)));
  const goldCost=rankFee+rarityFee;
  const sourceSocket=socketView(source),targetSocket=socketView(target);
  const returnedGem=sourceSocket?.gemId?{gemId:sourceSocket.gemId,stars:sourceSocket.stars,name:sourceSocket.gem.name}:null;
  const autoEquip=equippedId===source.id;
  const quoteId=sha(JSON.stringify({source,target,equippedId:equippedId??null,goldCost}));
  return {quoteId,sourceId:source.id,targetId:target.id,sourceName:enhancedName(source.item_name,rank),targetName:enhancedName(target.item_name,previousRank),resultName:enhancedName(target.item_name,rank),rank,previousRank,rankFee,rarityFee,goldCost,returnedGem,autoEquip,sourceBonuses:sourceBase,sourceEffectiveBonuses:addEquipmentStarBonuses(sourceBase,source.slot,source.ascension_stars??0),targetBonuses,targetEffectiveBonuses:withSocketBonuses({...target,bonuses_json:JSON.stringify(targetBonuses),enhancement_level:rank}),targetGem:targetSocket?.gemId?{name:targetSocket.gem.name,stars:targetSocket.stars}:null};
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
const socketMinEnhancement=3;
function socketView(row){
  const type=gemTypes.find(g=>g.plannedSlot===row.slot);if(!type)return null;
  const gemId=row.ranked_gem_id??row.gem_id??null;
  const stars=row.ranked_gem_id?row.ranked_stars:row.gem_id?1:null;
  return {minEnhancement:socketMinEnhancement,unlocked:row.enhancement_level>=socketMinEnhancement,gem:gemBonus(type.id,stars??1),gemId,stars,compatibleGemId:type.id};
}
function withSocketBonuses(row){
  const bonuses=parseBonuses(row.bonuses_json);
  const socket=socketView(row);
  if(socket?.unlocked&&socket.gemId===socket.gem.id){
    const {stat,amount}=socket.gem;
    bonuses[stat]=(bonuses[stat]??0)+amount;
  }
  return addEquipmentStarBonuses(bonuses,row.slot,row.ascension_stars??0);
}
export function equipmentBonusesForCharacter(db,characterId){
  const rows=db.prepare(`SELECT i.bonuses_json,i.slot,i.enhancement_level,i.ascension_stars,i.gem_id,g.gem_id AS ranked_gem_id,g.stars AS ranked_stars FROM character_equipment e
    JOIN character_items i ON i.id=e.item_instance_id LEFT JOIN ranked_item_gems g ON g.item_id=i.id WHERE e.character_id=?`).all(characterId);
  const total={strength:0,dexterity:0,intelligence:0,vitality:0,weaponPower:0,defense:0};
  for(const row of rows){const b=withSocketBonuses(row);for(const key of allowedBonusKeys)total[key]+=b[key]??0;}
  return total;
}
function itemView(row,equippedIds){
  const bonuses=withSocketBonuses(row);
  const quote=equipmentSaleQuote(row);
  const enhancementLevel=row.enhancement_level??0;
  return {instanceId:row.id,itemId:row.item_id,name:enhancedName(row.item_name,enhancementLevel),baseName:row.item_name,slot:row.slot,rarity:row.rarity,source:row.source,
    bonuses,equipped:equippedIds.has(row.id),salePrice:quote.salePrice,repurchasePrice:quote.repurchasePrice,acquiredAt:row.acquired_at,
    enhancementLevel,ascensionStars:row.ascension_stars??0,starAscension:equipmentStarOffer(row),socket:socketView(row),enhancement:enhancementOffer({...row,bonuses,enhancement_level:enhancementLevel})};
}
export function equipmentSnapshot(db,characterId){
  const rows=db.prepare('SELECT i.*,g.gem_id AS ranked_gem_id,g.stars AS ranked_stars FROM character_items i LEFT JOIN ranked_item_gems g ON g.item_id=i.id WHERE i.character_id=? ORDER BY i.acquired_at DESC,i.id').all(characterId);
  const equippedRows=db.prepare(`SELECT e.slot,e.item_instance_id FROM character_equipment e WHERE e.character_id=?`).all(characterId);
  const equippedIds=new Set(equippedRows.map(x=>x.item_instance_id));
  const bySlot=new Map(equippedRows.map(x=>[x.slot,x.item_instance_id]));
  const inventory=rows.map(r=>itemView(r,equippedIds));
  const byId=new Map(inventory.map(x=>[x.instanceId,x]));
  const equipped=equipmentSlots.map(slot=>({slot:slot.id,name:slot.name,icon:slot.icon,item:byId.get(bySlot.get(slot.id))??null}));
  const ownedStoreIds=new Set(rows.filter(x=>x.source==='camp_store').map(x=>x.item_id));
  const shop=campStoreItems.map(item=>({...item,bonuses:{...item.bonuses},owned:ownedStoreIds.has(item.id),enhancementLevel:0}));
  const buyback=db.prepare(`SELECT i.*,g.gem_id AS ranked_gem_id,g.stars AS ranked_stars
    FROM equipment_buyback i LEFT JOIN ranked_buyback_gems g ON g.item_id=i.id WHERE i.character_id=? ORDER BY i.sold_at DESC,i.id DESC`).all(characterId)
    .map(row=>({buybackId:row.id,itemId:row.item_id,name:enhancedName(row.item_name,row.enhancement_level??0),baseName:row.item_name,slot:row.slot,rarity:row.rarity,source:row.source,
      bonuses:withSocketBonuses(row),ascensionStars:row.ascension_stars??0,socket:socketView(row),enhancementLevel:row.enhancement_level??0,salePrice:row.sale_price,repurchasePrice:row.repurchase_price,soldAt:row.sold_at}));
  return {slots:equipmentSlots,shop,inventory,equipped,buyback,gems:gemInventory(db,characterId),bonuses:equipmentBonusesForCharacter(db,characterId),
    shopPolicy:'Six common starter items are available at camp. Stronger gear is earned through adventure rewards.',
    blacksmithPolicy:'Enhancements cost Gold, never destroy gear, and keep their upgrades when sold or repurchased.',
    blacksmith:{maxLevel:blacksmithMaxLevel,transferAvailable:true},starMaterials:demonTrialRewards(db,characterId)};
}
function applyResourceCaps(db,characterId,oldBonuses,newBonuses){
  const updated=db.prepare('SELECT * FROM characters WHERE id=?').get(characterId);
  const advancement=earnedAdvancement(db,updated),title=equippedTitleForCharacter(db,updated);
  const before=characterView(updated,oldBonuses,title,{},null,advancement).stats;
  const after=characterView(updated,newBonuses,title,{},null,advancement).stats;
  const oldMaxHealth=before.maxHealth,newMaxHealth=after.maxHealth,oldMaxMana=before.maxMana,newMaxMana=after.maxMana;
  db.prepare('UPDATE characters SET health=?,mana=? WHERE id=?').run(Math.min(updated.health,newMaxHealth),Math.min(updated.mana,oldMaxMana,newMaxMana),characterId);
  return {health:newMaxHealth,healthBefore:oldMaxHealth,mana:newMaxMana,manaBefore:oldMaxMana};
}

export function createEquipment(db,{clock=Date.now,rng=Math.random}={}){
  const readCharacter=db.prepare('SELECT id,gold FROM characters WHERE id=? AND account_id=?');
  const readItem=db.prepare('SELECT i.*,g.gem_id AS ranked_gem_id,g.stars AS ranked_stars FROM character_items i LEFT JOIN ranked_item_gems g ON g.item_id=i.id WHERE i.id=? AND i.character_id=?');
  const readEquipped=db.prepare('SELECT item_instance_id FROM character_equipment WHERE character_id=? AND slot=?');
  const readBuyback=db.prepare('SELECT i.*,g.gem_id AS ranked_gem_id,g.stars AS ranked_stars FROM equipment_buyback i LEFT JOIN ranked_buyback_gems g ON g.item_id=i.id WHERE i.id=? AND i.character_id=?');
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
    if(path==='/api/equipment/transfer-quote'){
      if(request.method!=='GET')return jsonError(json,'method_not_allowed',405);
      const account=authenticatedAccount(db,request,clock);if(!account)return jsonError(json,'not_authenticated',401);
      const characterId=url.searchParams.get('characterId')??'',sourceId=url.searchParams.get('sourceId')??'',targetId=url.searchParams.get('targetId')??'';
      if(!uuidPattern.test(characterId)||!sourceId||!targetId||sourceId.length>100||targetId.length>100)return jsonError(json,'invalid_input',400);
      const character=readCharacter.get(characterId,account.id);if(!character)return jsonError(json,'not_found',404);
      if(active.get(characterId))return jsonError(json,'encounter_active',409);
      const source=readItem.get(sourceId,characterId),target=readItem.get(targetId,characterId);
      const quote=transferPlan(source,target,source?readEquipped.get(characterId,source.slot)?.item_instance_id:null);
      if(quote.error)return jsonError(json,quote.error,quote.status);
      return json({quote,currentGold:character.gold});
    }
    if(path==='/api/equipment'){
      if(request.method!=='GET')return jsonError(json,'method_not_allowed',405);
      const account=authenticatedAccount(db,request,clock);if(!account)return jsonError(json,'not_authenticated',401);
      const characterId=url.searchParams.get('characterId')??'';
      if(!uuidPattern.test(characterId))return jsonError(json,'invalid_character',400);
      if(!readCharacter.get(characterId,account.id))return jsonError(json,'not_found',404);
      return json({equipment:equipmentSnapshot(db,characterId)});
    }
    const routes=new Set(['/api/equipment/buy','/api/equipment/equip','/api/equipment/unequip','/api/equipment/sell','/api/equipment/repurchase','/api/equipment/enhance','/api/equipment/socket','/api/equipment/gem-fuse','/api/equipment/transfer','/api/equipment/star-ascend']);
    if(!routes.has(path))return jsonError(json,'not_found',404);
    if(request.method!=='POST')return jsonError(json,'method_not_allowed',405);
    if(request.headers.get('origin')!==url.origin)return jsonError(json,'invalid_origin',403);
    if(request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')return jsonError(json,'invalid_content_type',415);
    const raw=await request.text();if(Buffer.byteLength(raw)>2048)return jsonError(json,'body_too_large',413);
    let body;try{body=JSON.parse(raw);}catch{return jsonError(json,'invalid_json',400);}
    const isBuy=path.endsWith('/buy'),isUnequip=path.endsWith('/unequip'),isSell=path.endsWith('/sell'),isRepurchase=path.endsWith('/repurchase'),isEnhance=path.endsWith('/enhance'),isSocket=path.endsWith('/socket');
    const isFuse=path.endsWith('/gem-fuse'),isTransfer=path.endsWith('/transfer'),isStar=path.endsWith('/star-ascend');
    const expected=isStar?['characterId','itemInstanceId','expectedStarRank','requestId']:isTransfer?['characterId','sourceId','targetId','quoteId','requestId']:isFuse?['characterId','gemId','stars','requestId']:isSocket?['characterId','itemInstanceId','gemId','stars','expectedGemId','expectedStars','requestId']:isBuy?['characterId','itemId','requestId']:isUnequip?['characterId','slot','requestId']:
      isSell?['characterId','itemInstanceId','requestId']:isRepurchase?['characterId','buybackId','requestId']:['characterId','itemInstanceId','requestId'];
    if(!exactKeys(body,expected)||typeof body.characterId!=='string'||!uuidPattern.test(body.characterId)||
      (isTransfer?![body.sourceId,body.targetId].every(id=>typeof id==='string'&&id.length>0&&id.length<=100)||typeof body.quoteId!=='string'||!(/^[0-9a-f]{64}$/).test(body.quoteId):isFuse?typeof body.gemId!=='string'||body.gemId.length>64||!Number.isInteger(body.stars):isUnequip?!equipmentSlots.some(slot=>slot.id===body.slot):
        typeof body[isBuy?'itemId':isRepurchase?'buybackId':'itemInstanceId']!=='string'||body[isBuy?'itemId':isRepurchase?'buybackId':'itemInstanceId'].length>100)||
      (isStar&&(!Number.isInteger(body.expectedStarRank)||body.expectedStarRank<0||body.expectedStarRank>5))||
      (isSocket&&(![body.gemId,body.expectedGemId].every(id=>id===null||typeof id==='string'&&id.length<=64)||![[body.gemId,body.stars],[body.expectedGemId,body.expectedStars]].every(([id,stars])=>id===null?stars===null:Number.isInteger(stars)&&stars>=1&&stars<=5)))||
      typeof body.requestId!=='string'||!uuidPattern.test(body.requestId))return jsonError(json,'invalid_input',400);
    const account=authenticatedAccount(db,request,clock);if(!account)return jsonError(json,'not_authenticated',401);
    if(!readCharacter.get(body.characterId,account.id))return jsonError(json,'not_found',404);
    begin();
    try{
      const duplicate=prior(json,account,body);if(duplicate){db.exec('ROLLBACK');return duplicate;}
      const character=readCharacter.get(body.characterId,account.id);if(!character){rollback();return jsonError(json,'not_found',404);}
      if(active.get(character.id)){rollback();return jsonError(json,'encounter_active',409);}
      let payload;
      if(isStar){
        const oldBonuses=equipmentBonusesForCharacter(db,character.id);
        const result=spendEquipmentStar(db,character.id,body.itemInstanceId,body.expectedStarRank,body.requestId);
        if(result.error){rollback();return jsonError(json,result.error,result.status);}
        const resourceCaps=applyResourceCaps(db,character.id,oldBonuses,equipmentBonusesForCharacter(db,character.id));
        payload={ok:true,action:'star_ascended',...result,equipment:equipmentSnapshot(db,character.id),resourceCaps};
      }else if(isTransfer){
        const source=readItem.get(body.sourceId,character.id),target=readItem.get(body.targetId,character.id);
        const plan=transferPlan(source,target,source?readEquipped.get(character.id,source.slot)?.item_instance_id:null);
        if(plan.error){rollback();return jsonError(json,plan.error,plan.status);}
        if(plan.quoteId!==body.quoteId){rollback();return jsonError(json,'stale_transfer',409);}
        if(character.gold<plan.goldCost){rollback();return jsonError(json,'insufficient_gold',409,{requiredGold:plan.goldCost,currentGold:character.gold});}
        const oldBonuses=equipmentBonusesForCharacter(db,character.id);
        if(plan.returnedGem){
          const {gemId,stars}=plan.returnedGem;
          const stock=db.prepare('SELECT quantity FROM character_gems WHERE character_id=? AND gem_id=? AND stars=?').get(character.id,gemId,stars);
          if(stock?.quantity>=1000000){rollback();return jsonError(json,'gem_stock_limit',409);}
          grantLooseGems(db,character.id,gemId,stars);
          db.prepare('DELETE FROM ranked_item_gems WHERE item_id=?').run(source.id);
        }
        db.prepare('UPDATE character_items SET bonuses_json=?,enhancement_level=0,gem_id=NULL WHERE id=? AND character_id=?').run(JSON.stringify(plan.sourceBonuses),source.id,character.id);
        db.prepare('UPDATE character_items SET bonuses_json=?,enhancement_level=? WHERE id=? AND character_id=?').run(JSON.stringify(plan.targetBonuses),plan.rank,target.id,character.id);
        if(plan.autoEquip)db.prepare('UPDATE character_equipment SET item_instance_id=?,equipped_at=CURRENT_TIMESTAMP WHERE character_id=? AND slot=?').run(target.id,character.id,source.slot);
        db.prepare('UPDATE characters SET gold=gold-? WHERE id=?').run(plan.goldCost,character.id);
        const resourceCaps=applyResourceCaps(db,character.id,oldBonuses,equipmentBonusesForCharacter(db,character.id));
        payload={ok:true,action:'transferred',transfer:plan,goldSpent:plan.goldCost,equipment:equipmentSnapshot(db,character.id),resourceCaps};
      }else if(isFuse){
        const result=fuseLooseGems(db,character.id,body.gemId,body.stars);
        if(result.error){rollback();return jsonError(json,result.error,result.status);}
        payload={ok:true,action:'gem_fused',fusion:result,equipment:equipmentSnapshot(db,character.id)};
      }else if(isBuy){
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
        db.prepare(`INSERT INTO character_items(id,character_id,item_id,item_name,slot,rarity,source,bonuses_json,enhancement_level,gem_id,ascension_stars)
          VALUES (?,?,?,?,?,?,?,?,?,?,?)`).run(itemInstanceId,character.id,item.item_id,item.item_name,item.slot,item.rarity,item.source,item.bonuses_json,item.enhancement_level??0,item.gem_id,item.ascension_stars);
        if(item.ranked_gem_id)db.prepare('INSERT INTO ranked_item_gems(item_id,gem_id,stars) VALUES (?,?,?)').run(itemInstanceId,item.ranked_gem_id,item.ranked_stars);
        db.prepare('DELETE FROM equipment_buyback WHERE id=? AND character_id=?').run(item.id,character.id);
        payload={ok:true,action:'repurchased',itemInstanceId,itemId:item.item_id,goldSpent:item.repurchase_price,equipment:equipmentSnapshot(db,character.id)};
      }else if(isSell){
        const item=readItem.get(body.itemInstanceId,character.id);if(!item){rollback();return jsonError(json,'item_not_owned',404);}
        const quote=equipmentSaleQuote(item);
        const oldBonuses=equipmentBonusesForCharacter(db,character.id);
        const equipped=Boolean(db.prepare('SELECT 1 AS present FROM character_equipment WHERE character_id=? AND item_instance_id=?').get(character.id,item.id));
        if(equipped){rollback();return jsonError(json,'item_equipped',409);}
        const buybackId=randomUUID();
        db.prepare(`INSERT INTO equipment_buyback(id,character_id,item_id,item_name,slot,rarity,source,bonuses_json,enhancement_level,gem_id,ascension_stars,sale_price,repurchase_price)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(buybackId,character.id,item.item_id,item.item_name,item.slot,item.rarity,item.source,item.bonuses_json,item.enhancement_level??0,item.gem_id,item.ascension_stars,quote.salePrice,quote.repurchasePrice);
        if(item.ranked_gem_id)db.prepare('INSERT INTO ranked_buyback_gems(item_id,gem_id,stars) VALUES (?,?,?)').run(buybackId,item.ranked_gem_id,item.ranked_stars);
        db.prepare('DELETE FROM character_items WHERE id=? AND character_id=?').run(item.id,character.id);
        db.prepare('UPDATE characters SET gold=gold+? WHERE id=?').run(quote.salePrice,character.id);
        const newBonuses=equipmentBonusesForCharacter(db,character.id);
        const resourceCaps=applyResourceCaps(db,character.id,oldBonuses,newBonuses);
        payload={ok:true,action:'sold',itemId:item.item_id,itemName:enhancedName(item.item_name,item.enhancement_level??0),wasEquipped:equipped,goldEarned:quote.salePrice,
          buybackPrice:quote.repurchasePrice,equipment:equipmentSnapshot(db,character.id),resourceCaps};
      }else if(isSocket){
        const item=readItem.get(body.itemInstanceId,character.id);
        if(!item){rollback();return jsonError(json,'item_not_owned',404);}
        const socket=socketView(item);
        if(!socket?.unlocked){rollback();return jsonError(json,'socket_locked',409);}
        if(socket.gemId!==body.expectedGemId||socket.stars!==body.expectedStars){rollback();return jsonError(json,'stale_socket',409);}
        if(body.gemId!==null&&body.gemId!==socket.compatibleGemId){rollback();return jsonError(json,'invalid_gem',400);}
        if(body.gemId===socket.gemId&&body.stars===socket.stars){rollback();return jsonError(json,'socket_unchanged',409);}
        const oldBonuses=equipmentBonusesForCharacter(db,character.id);
        if(body.gemId!==null&&!consumeLooseGem(db,character.id,body.gemId,body.stars)){rollback();return jsonError(json,'gem_not_owned',409);}
        if(socket.gemId){
          const stock=db.prepare('SELECT quantity FROM character_gems WHERE character_id=? AND gem_id=? AND stars=?').get(character.id,socket.gemId,socket.stars);
          if(stock?.quantity>=1000000){rollback();return jsonError(json,'gem_stock_limit',409);}
          grantLooseGems(db,character.id,socket.gemId,socket.stars);
        }
        db.prepare('DELETE FROM ranked_item_gems WHERE item_id=?').run(item.id);
        db.prepare('UPDATE character_items SET gem_id=NULL WHERE id=? AND character_id=?').run(item.id,character.id);
        if(body.gemId!==null)db.prepare('INSERT INTO ranked_item_gems(item_id,gem_id,stars) VALUES (?,?,?)').run(item.id,body.gemId,body.stars);
        const resourceCaps=applyResourceCaps(db,character.id,oldBonuses,equipmentBonusesForCharacter(db,character.id));
        payload={ok:true,action:'socketed',gemId:body.gemId,stars:body.stars,goldSpent:0,equipment:equipmentSnapshot(db,character.id),resourceCaps};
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
