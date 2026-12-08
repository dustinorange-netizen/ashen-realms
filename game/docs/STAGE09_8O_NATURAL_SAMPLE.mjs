// Actual HTTP handlers in disposable databases; no seeded gear, character levels, victories or currency.
import {createHash,randomUUID} from 'node:crypto';
import {openDatabase} from '../src/db.mjs';
import {createCharacters} from '../src/characters.mjs';
import {createCombat} from '../src/combat.mjs';
import {createEquipment} from '../src/equipment.mjs';
import {handle} from '../src/app.mjs';
import {routeNodes} from '../src/route.mjs';
import {expandedAreas} from '../src/expanded-areas.mjs';
import {frontierAreas} from '../src/frontier.mjs';
const frugal=process.env.POLICY==='frugal';
const now=Date.parse('2026-12-08T12:00:00Z'), origin='http://127.0.0.1:8787',token='a'.repeat(64);
for(const cls of (process.env.CLASSES??'assassin,warrior,mage,ranger,necromancer,paladin').split(',')){
const db=openDatabase(':memory:');let seed=1931;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
let id,records=[],money={rewards:0,quest:0,restore:0,potions:0,gear:0,enhance:0,sales:0},stop='battle cap';
try{
db.prepare('INSERT INTO accounts(id) VALUES(?)').run('a');db.prepare('INSERT INTO credentials(account_id,username,salt,password_hash) VALUES (?,?,?,?)').run('a','auser','0'.repeat(32),'0'.repeat(128));db.prepare('INSERT INTO sessions(token_hash,account_id,expires_at) VALUES (?,?,?)').run(createHash('sha256').update(token).digest('hex'),'a',now+60000);
const clock=()=>now,characters=createCharacters(db,{clock}),combat=createCombat(db,{clock,rng,expandedEnabled:true}),equipment=createEquipment(db,{clock,rng});
async function call(path,body){const res=await handle(new Request(origin+path,{method:body?'POST':'GET',headers:{cookie:'ashen_session='+token,...(body?{origin,'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})}),{origin,characters,combat,equipment,health:()=>true,assets:{}});const out=await res.json();if(!res.ok)throw Error(path+' '+res.status+' '+JSON.stringify(out));return out;}
const post=(path,body)=>call(path,{characterId:id,requestId:randomUUID(),...body}), overview=()=>call('/api/combat?characterId='+id);
id=(await call('/api/characters',{name:'NaturalHero',classId:cls})).character.id;
const score=b=> (b.weaponPower??0)*4+(b.defense??0)*3+(b.vitality??0)*2+(b.strength??0)*1.5+(b.dexterity??0)*1.5+(b.intelligence??0)*1.5;
let lastFailed=null, repeatNeeded=0;
for(let n=0;n<Number(process.env.BATTLES??75);n++){
 let v=await overview();if(v.character.stats.health===0){await post('/api/combat/recover',{});v=await overview();}
 if(v.mail.canClaim){await post('/api/combat/mail-claim',{day:v.mail.day});v=await overview();}
 for(const [qs,day] of [[v.journal.quests,v.journal.day],[v.journal.weeklyQuests,v.journal.weekStart]])for(const q of qs)if(!q.claimed&&q.progress>=q.target){let before=v.character.gold;await post('/api/combat/quest-claim',{questId:q.id,day});v=await overview();money.quest+=v.character.gold-before;}
 let best=v.journal.achievements.filter(x=>x.unlocked).sort((a,b)=>score(b.bonuses)-score(a.bonuses))[0];if(best&&best.id!==v.journal.equippedTitleId){await post('/api/combat/title-select',{titleId:best.id});v=await overview();}
 let relic=v.journal.relics.filter(x=>x.unlocked).sort((a,b)=>score(b.bonuses)-score(a.bonuses))[0];if(relic&&relic.id!==v.journal.equippedRelicId){await post('/api/combat/relic-select',{relicId:relic.id});v=await overview();}
 if(v.journal.companions.some(x=>x.id==='moonveil_moth'&&x.unlocked)&&v.journal.equippedCompanionId!=='moonveil_moth'){await post('/api/combat/companion-select',{companionId:'moonveil_moth'});v=await overview();}
 while(v.skills.available){const node=v.skills.branches.flatMap(b=>b.nodes).find(x=>!x.reason);if(!node)break;await post('/api/combat/skill-rank',{skillId:node.id,expectedRank:node.rank});v=await overview();}
 // Recover only as needed, from earned balance. Buy/equip starter or earned drops; no injection.
 for(const resource of ['health','mana'])while(v.character.stats[resource]<v.character.stats[resource==='health'?'maxHealth':'maxMana']*(resource==='health'?(frugal?.48:.75):(frugal?.12:.55))&&v.restore[resource].canAfford&&v.restore[resource].amount>0){const r=await post('/api/combat/restore',{resource});money.restore+=r.goldSpent;v=await overview();}
 const reserve=frugal?40+12*v.character.level:2*(45+8*v.character.level)+40+12*v.character.level;
 for(const slot of v.equipment.equipped){if(!slot.item){const shop=v.equipment.shop.find(x=>x.slot===slot.slot&&!x.owned);if(shop&&v.character.gold>=shop.price+reserve){let r=await post('/api/equipment/buy',{itemId:shop.id});money.gear+=r.goldSpent;v=await overview();}}
 const candidates=v.equipment.inventory.filter(x=>x.slot===slot.slot).sort((a,b)=>score(b.bonuses)-score(a.bonuses));const item=candidates[0],current=v.equipment.equipped.find(x=>x.slot===slot.slot).item;if(item&&item.instanceId!==current?.instanceId){await post('/api/equipment/equip',{itemInstanceId:item.instanceId});v=await overview();}}
 // Upgrade one affordable equipped piece per fight, prioritizing weapon and armor, up to modest level-scaled cap.
 const targetRank=Math.min(8,Math.floor(v.character.level/8));for(const slot of [...v.equipment.equipped].sort((a,b)=> (['weapon','armor'].includes(b.slot)?1:0)-(['weapon','armor'].includes(a.slot)?1:0))){const item=slot.item;if(item&&item.enhancementLevel<targetRank){const {enhancementOffer}=await import('../src/equipment.mjs');const offer=enhancementOffer({rarity:item.rarity,enhancement_level:item.enhancementLevel,slot:item.slot});if(v.character.gold>=offer.goldCost+reserve){const r=await post('/api/equipment/enhance',{itemInstanceId:item.instanceId});money.enhance+=r.goldSpent;v=await overview();break;}}}
 for(const pot of v.potions.items)if(pot.id==='health'&&pot.quantity<1&&v.character.gold>=pot.goldCost+reserve){const r=await post('/api/combat/potion-buy',{potionId:pot.id,quantity:1});money.potions+=r.goldSpent;v=await overview();}
 let route=v.route.nodes.find(x=>x.status==='available'), area=[...v.expanded.areas,...v.expanded.beyond.areas].filter(a=>a.id!=='demon_trials'&&a.id!=='class_advancement').flatMap(a=>a.enemies.filter(e=>e.status==='available').map(e=>({areaId:a.id,enemyId:e.id,level:e.level}))).at(0);
 let target=route?{routeNode:route.id}:area?{areaId:area.areaId,enemyId:area.enemyId}:null;
 if(!target){stop='main campaign complete or no available main encounter';break;}
 const key=JSON.stringify(target),hunt=v.hunts.find(h=>h.status==='available');
 if((repeatNeeded>0||(!route&&area.level>v.character.level+2))&&hunt){target={huntId:hunt.id,huntDifficulty:'normal'};repeatNeeded=Math.max(0,repeatNeeded-1);}else if(repeatNeeded>0&&!hunt){const cleared=v.route.nodes.filter(x=>x.status==='cleared').at(-1);if(cleared)target={routeNode:cleared.id};else target={enemyId:'ash_wolf'};repeatNeeded--;}
 const startLevel=v.character.level,startGold=v.character.gold,stock=Object.fromEntries(v.potions.items.map(x=>[x.id,x.quantity]));let r=await post('/api/combat/start',target),used=0,hp=0,mp=0;
 for(let t=0;t<100&&r.encounter.status==='active';t++){const s=r.character.stats,cd=r.encounter.abilityCooldowns??{},a=v.ability,off=v.offensiveAbility;let act={action:'attack'};
 if(s.health<s.maxHealth*.42&&stock.health>0&&used<2){act={action:'potion',potionId:'health'};stock.health--;hp++;used++;}else if(['paladin','necromancer'].includes(cls)&&s.health<s.maxHealth*.8&&s.mana>=a.manaCost&&!cd[a.id])act={action:'ability',abilityId:a.id};else if((!frugal||r.encounter.enemy.health>Math.max(s.strength,s.dexterity,s.intelligence))&&off?.unlocked&&s.mana>=off.manaCost&&!cd[off.id])act={action:'ability',abilityId:off.id};else if((!frugal||r.encounter.enemy.health>Math.max(s.strength,s.dexterity,s.intelligence))&&s.mana>=a.manaCost&&!cd[a.id])act={action:'ability',abilityId:a.id};else if(stock.mana>0&&used<2&&s.health>s.maxHealth*.7&&s.mana<s.maxMana*.5){act={action:'potion',potionId:'mana'};stock.mana--;mp++;used++;}
 r=await post('/api/combat/action',{encounterId:r.encounter.id,expectedTurn:r.encounter.turn,...act});}
 if(r.encounter.status==='active'){stop='turn cap';break;}
 const reward=r.reward?.gold??0;money.rewards+=reward;records.push({target,enemy:r.encounter.enemy.id,level:startLevel,levelAfter:r.character.level,result:r.encounter.status,turns:r.encounter.turn,health:r.character.stats.health,mana:r.character.stats.mana,goldBefore:startGold,goldAfter:r.character.gold,reward,hp,mp});
 if(r.encounter.status==='defeat'){repeatNeeded=3;lastFailed=key;}else if(!target.huntId&&key===JSON.stringify(target))lastFailed=null;
 }
 const final=await overview();console.log(JSON.stringify({cls,policy:frugal?'frugal':'restore-heavy',stop,money,records,level:final.character.level,xp:final.character.xp,gold:final.character.gold,route:final.route.completed,regions:[...final.expanded.areas,...final.expanded.beyond.areas].map(a=>({id:a.id,cleared:a.enemies.filter(e=>e.status==='cleared').length})),gear:final.equipment.equipped.map(s=>({slot:s.slot,item:s.item?.itemId,rank:s.item?.enhancementLevel})),titles:final.journal.achievements.filter(a=>a.id.startsWith('tower_')).map(a=>a.title)}));
}catch(e){console.log(JSON.stringify({cls,error:String(e),records,money}));}finally{db.close();}
}
