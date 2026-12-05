import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createHash} from 'node:crypto';
import {campStoreItems} from '../src/equipment.mjs';
import {towerFloors,towerFloorRewards,towerSnapshot} from '../src/tower.mjs';
import {frontierRewards} from '../src/frontier.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const app=read('public/app.js').toString();
const node=(tag,text,cls)=>({tag,text,cls,children:[],append(...children){this.children.push(...children)}});
const image=(src,alt,cls,fallback)=>({src,alt,cls,fallback});
const {equipmentArt,towerRewardPreview}=runInNewContext(app.slice(app.indexOf('const equipmentArtFiles='),app.indexOf('function rewardFromTower('))+'\n({equipmentArt,towerRewardPreview})',{node,image});
const items=[campStoreItems[2],towerFloorRewards[7],towerFloorRewards[20],frontierRewards.frostgate_regent];
const files=['gear-wayfarer-padded-armor.webp','gear-wardenplate.webp','gear-sanctum-plate.webp','gear-regent-bulwark.webp'];
test('Every canonical armor item has distinct identity-based transparent artwork and preserves slot fallback',()=>{
 const hashes=new Set();
 for(const [i,item] of items.entries()){
  const id=item.itemId??item.id,path='/art/'+files[i],b=read('public'+path);
  hashes.add(createHash('sha256').update(b).digest('hex'));
  assert.equal(b.toString('ascii',8,12),'WEBP');assert.ok(b.includes(Buffer.from('ALPH'))||b.includes(Buffer.from('VP8L')));
  assert.ok(read('src/server.mjs').toString().includes(path));
  for(const variant of [item,{itemId:id,name:'+4 '+item.name,slot:'armor',instanceId:'instance'},{itemId:id,name:'+8 '+item.name,slot:'armor',buybackId:'sold'}]){
   for(const frame of ['sidebar-equipment-art-frame','inventory-item-art-frame','camp-detail-art']){
    const art=equipmentArt('armor',variant.name,frame,variant).children[0];assert.equal(art.src,path);assert.equal(art.fallback,'/art/gear-armor-premium.webp');
   }
  }
  assert.equal(towerRewardPreview(item,true).children[0].children[0].src,path);
 }
 assert.equal(hashes.size,4);
 for(const slot of ['weapon','helmet','armor','boots','ring','necklace'])for(const item of [null,{itemId:'unknown'},{itemId:'__proto__'}])assert.equal(equipmentArt(slot,'fallback','frame',item).children[0].src,`/art/gear-${slot}-premium.webp`);
 assert.equal(equipmentArt('ring','invalid slot','frame',items[0]).children[0].src,'/art/gear-ring-premium.webp');
});
test('Armor Tower snapshot includes stable reward identities without changing rewards; all equipment surfaces pass the actual item',()=>{
 const db={prepare:()=>({all:()=>[]})};const state=towerSnapshot(db,'sample',{tower:{eligible:true}});
 for(const floor of [7,20]){const actual=state.floors.find(f=>f.floor===floor).reward,expected=towerFloorRewards[floor];assert.equal(actual.itemId,expected.itemId);assert.equal(actual.name,expected.name);assert.equal(actual.rarity,expected.rarity);assert.equal(actual.slot,expected.slot);}
 assert.equal(state.floors.length,towerFloors.length);
 for(const fragment of ["'sidebar-equipment-art-frame',item)","'inventory-item-art-frame',item)","'camp-detail-art',item)","'tower-reward-art-frame',reward)"])assert.ok(app.includes(fragment));
});
