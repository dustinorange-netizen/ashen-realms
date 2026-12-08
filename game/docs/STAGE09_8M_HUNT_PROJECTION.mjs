// Catalog arithmetic, not a combat simulator. Every modeled hunt succeeds.
import {huntContracts,scaledHuntEnemy} from '../src/hunts.mjs';
import {potionOffer} from '../src/consumables.mjs';
const c=huntContracts[0];
function projection(updated){let xp=117349,level=48,wins=0,gold=0;while(level<95){const e=scaledHuntEnemy(c,level);xp+=updated?e.xp:30+26*e.level;gold+=updated?e.gold:10+7*e.level;wins++;while(level<100&&xp>=50*level*(level+1))level++;}return {wins,grossGold:gold,totalXp:xp,level};}
console.log(JSON.stringify({assumptions:'Starting at 117349 cumulative XP (level 48), all normal hunts won, excludes all other rewards and expenses.',previous:projection(false),updated:projection(true),sample:[20,30,40,55,60,75,95,100].map(level=>{const e=scaledHuntEnemy(c,level),hp=potionOffer({level},'health',{health:100}).goldCost,mp=potionOffer({level},'mana',{mana:100}).goldCost;return {level,enemyLevel:e.level,oldXp:30+26*e.level,newXp:e.xp,oldGold:10+7*e.level,newGold:e.gold,hpPotion:hp,mpPotion:mp,netAfterBoth:e.gold-hp-mp};})},null,2));
