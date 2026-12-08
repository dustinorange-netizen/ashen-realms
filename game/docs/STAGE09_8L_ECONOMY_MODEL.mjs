// Read-only catalog arithmetic; not a simulated player journey or a promise of attainable wins.
import {readFileSync} from 'node:fs';
import {expandedAreas} from '../src/expanded-areas.mjs';
import {frontierAreas,frontierRoute} from '../src/frontier.mjs';
import {towerFloors} from '../src/tower.mjs';
import {enhancementCost,enhancementSuccessChance,campStoreItems} from '../src/equipment.mjs';
import {scaledHuntEnemy,huntContracts} from '../src/hunts.mjs';
import {potionOffer} from '../src/consumables.mjs';
import {vaultTiers} from '../src/vault.mjs';
import {fusionQuantity} from '../src/gems.mjs';
const src=readFileSync(new URL('../src/combat.mjs',import.meta.url),'utf8');
const route=Array.from(src.slice(src.indexOf('const enemyDefinitions = ['),src.indexOf('const enemies =')).matchAll(/xp:(\d+),gold:(\d+)/g),m=>({xp:+m[1],gold:+m[2]}));
if(route.length!==5)throw Error('Unexpected introductory route');
const sum=(a,k)=>a.reduce((s,e)=>s+e[k],0),xpFor=level=>50*level*(level-1);
function levelAt(xp){let level=1;while(level<100&&xp>=xpFor(level+1))level++;return {level,remainingXp:xp-xpFor(level)};}
const stages=[{name:'Introduction',enemies:route},...expandedAreas,...frontierAreas.filter(a=>frontierRoute.some(r=>r.id===a.id&&r.kind==='territory'))];
let xp=0,gold=0;
const campaign=stages.map(a=>{const earnedXp=sum(a.enemies,'xp'),earnedGold=sum(a.enemies,'gold');xp+=earnedXp;gold+=earnedGold;return {name:a.name,encounters:a.enemies.length,xp:earnedXp,gold:earnedGold,cumulativeXp:xp,cumulativeGold:gold,...levelAt(xp)};});
const tower30={xp:sum(towerFloors.slice(0,30),'xp'),gold:sum(towerFloors.slice(0,30),'gold')};
const enhancement=[5,8,10,15].map(rank=>({rank,...Object.fromEntries(['common','rare','epic','legendary'].map(rarity=>[rarity,Math.round(6*Array.from({length:rank},(_,n)=>enhancementCost({rarity,enhancement_level:n})/enhancementSuccessChance(n+1)).reduce((a,b)=>a+b,0))]))}));
const hunts=[55,75,95].map(level=>{const e=scaledHuntEnemy(huntContracts[0],level,'normal'),health=potionOffer({level},'health',{health:100,mana:100}).goldCost,mana=potionOffer({level},'mana',{health:100,mana:100}).goldCost;return {level,enemyLevel:e.level,xp:e.xp,gold:e.gold,healthPotion:health,manaPotion:mana,netOneHealth:e.gold-health,netOneOfEach:e.gold-health-mana};});
const gemFusion=[1,2,3,4,5].map(rank=>({rank,oneStarEquivalent:fusionQuantity**(rank-1),sixPieces:6*fusionQuantity**(rank-1)}));
console.log(JSON.stringify({campaign,tower30,combinedWithTower30:{xp:xp+tower30.xp,gold:gold+tower30.gold,...levelAt(xp+tower30.xp)},xpTargets:[55,75,85,95,100].map(level=>({level,xp:xpFor(level),gapAfterCampaign:Math.max(0,xpFor(level)-xp),gapAfterTower30:Math.max(0,xpFor(level)-xp-tower30.xp)})),starterGear:sum(campStoreItems,'price'),enhancement,hunts,vaultTiers,gemFusion},null,2));
