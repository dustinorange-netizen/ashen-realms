import test from 'node:test';
import assert from 'node:assert/strict';
import {enhancementCost,enhancementSuccessChance,enhancementOffer} from '../src/equipment.mjs';
const bases={common:90,uncommon:120,rare:170,epic:240,legendary:320,mythic:430};
const old=(base,n)=>Math.round(base*(1+(n-1)*.8+Math.max(0,n-2)*.12*n));
const chance=[0,1,.95,.90,.85,.80,.75,.70,.65,.60,.50,.45,.40,.25,.15,.10];
test('All 90 enhancement prices: starter unchanged, subsequent reductions, strictly increasing cost and rarity; odds unchanged',()=>{
 for(const [rarity,base] of Object.entries(bases)){
  let previous=0;for(let rank=1;rank<=15;rank++){
   const item={rarity,slot:'weapon',enhancement_level:rank-1};const offer=enhancementOffer(item),price=enhancementCost(item);
   assert.equal(offer.goldCost,price);assert.equal(offer.successChance,chance[rank]);assert.ok(price>previous);previous=price;
   if(rank<=3)assert.equal(price,old(base,rank));else assert.ok(price<old(base,rank));
  }assert.equal(enhancementOffer({rarity,slot:'weapon',enhancement_level:15}).available,false);
 }
 for(let rank=1;rank<=15;rank++){const prices=Object.keys(bases).map(rarity=>enhancementCost({rarity,enhancement_level:rank-1}));assert.deepEqual(prices,[...prices].sort((a,b)=>a-b));assert.equal(new Set(prices).size,6);}
});
test('Legendary full set expected cost matches affordability targets without changing chance',()=>{
 const expected=rank=>Math.round(6*Array.from({length:rank},(_,i)=>enhancementCost({rarity:'legendary',enhancement_level:i})/enhancementSuccessChance(i+1)).reduce((a,b)=>a+b,0));
 assert.deepEqual([3,5,8,10,15].map(expected),[11871,28801,71150,120604,673419]);
});
