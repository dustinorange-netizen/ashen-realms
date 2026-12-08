import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createHash} from 'node:crypto';
import {campStoreItems} from '../src/equipment.mjs';
import {towerFloors,towerFloorRewards,towerSnapshot} from '../src/tower.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const app=read('public/app.js').toString();
const node=(tag,text,cls)=>({tag,text,cls,children:[],append(...children){this.children.push(...children)}});
const image=(src,alt,cls,fallback)=>({src,alt,cls,fallback});
const {equipmentArt,towerRewardPreview}=runInNewContext(app.slice(app.indexOf('const equipmentArtFiles='),app.indexOf('function rewardFromTower('))+'\n({equipmentArt,towerRewardPreview})',{node,image});
const items=[campStoreItems[3],towerFloorRewards[10],towerFloorRewards[22]];
const files=['gear-pathrunner-boots.webp','gear-ascendant-striders.webp','gear-dusk-striders.webp'];
test('Every canonical boots has distinct identity-based transparent artwork and preserves slot fallback',()=>{
 const hashes=new Set();
 for(const [i,item] of items.entries()){
  const id=item.itemId??item.id,path='/art/'+files[i],b=read('public'+path);
  hashes.add(createHash('sha256').update(b).digest('hex'));
  assert.equal(b.toString('ascii',8,12),'WEBP');assert.ok(b.includes(Buffer.from('ALPH'))||b.includes(Buffer.from('VP8L')));
  assert.ok(read('src/server.mjs').toString().includes(path));
  for(const variant of [item,{itemId:id,name:'+4 '+item.name,slot:'boots',instanceId:'instance'},{itemId:id,name:'+8 '+item.name,slot:'boots',buybackId:'sold'}]){
   for(const frame of ['sidebar-equipment-art-frame','inventory-item-art-frame','camp-detail-art']){
    const art=equipmentArt('boots',variant.name,frame,variant).children[0];assert.equal(art.src,path);assert.equal(art.fallback,'/art/gear-boots-premium.webp');
   }
  }
  assert.equal(towerRewardPreview(item,true).children[0].children[0].src,path);
 }
 assert.equal(hashes.size,3);
 for(const slot of ['weapon','helmet','armor','boots','ring','necklace'])for(const item of [null,{itemId:'unknown'},{itemId:'__proto__'}])assert.equal(equipmentArt(slot,'fallback','frame',item).children[0].src,`/art/gear-${slot}-premium.webp`);
 assert.equal(equipmentArt('ring','invalid slot','frame',items[0]).children[0].src,'/art/gear-ring-premium.webp');
});
test('Boots Tower snapshot includes stable reward identities without changing rewards; all equipment surfaces pass the actual item',()=>{
 const db={prepare:()=>({all:()=>[]})};const state=towerSnapshot(db,'sample',{tower:{eligible:true}});
 for(const floor of [10,22]){const actual=state.floors.find(f=>f.floor===floor).reward,expected=towerFloorRewards[floor];assert.equal(actual.itemId,expected.itemId);assert.equal(actual.name,expected.name);assert.equal(actual.rarity,expected.rarity);assert.equal(actual.slot,expected.slot);}
 assert.equal(state.floors.length,towerFloors.length);
 for(const fragment of ["'sidebar-equipment-art-frame',item)","'inventory-item-art-frame',item)","'camp-detail-art',item)","'tower-reward-art-frame',reward)"])assert.ok(app.includes(fragment));
});

test('Glacier reward art uses stable item IDs in inventory, equip, buyback and reward previews',()=>{
 for(const [id,slot,file] of [['frontier_rimeclad_striders','boots','gear-rimeclad-striders.webp'],['frontier_tyrant_edge','weapon','gear-glacier-tyrant-edge.webp']]){
 const path='/art/'+file,b=read('public'+path);assert.equal(b.toString('ascii',8,12),'WEBP');assert.ok(b.includes(Buffer.from('ALPH'))||b.includes(Buffer.from('VP8L')));
 for(const variant of [{itemId:id,slot,name:'Reward'},{itemId:id,slot,instanceId:'item',name:'+15 reward'},{itemId:id,slot,buybackId:'sold',name:'Reward'}]){
 for(const frame of ['sidebar-equipment-art-frame','inventory-item-art-frame','camp-detail-art']){const img=equipmentArt(slot,variant.name,frame,variant).children[0];assert.equal(img.src,path);assert.equal(img.fallback,`/art/gear-${slot}-premium.webp`);}
 assert.equal(towerRewardPreview({...variant,rarity:'epic',bonuses:{}},true).children[0].children[0].src,path);
 }
 assert.equal(equipmentArt('ring','Wrong slot','frame',{itemId:id}).children[0].src,'/art/gear-ring-premium.webp');
 }
});
