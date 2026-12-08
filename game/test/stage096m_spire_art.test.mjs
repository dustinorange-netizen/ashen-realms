import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {towerFloors} from '../src/tower.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
test('Frostbound Spire collector cards use canonical IDs and all five battle sprites retain alpha and SVG fallback',()=>{
 const app=read('public/app.js').toString();
 const cards=runInNewContext(app.slice(app.indexOf('const collectorTowerCards='),app.indexOf('const collectorIntroCards='))+'\ncollectorTowerCards');
 const routes=runInNewContext(app.slice(app.indexOf('const expandedEnemyArt='),app.indexOf('const enemyAttackFx='))+'\n({battleArtPath,battleEnemyFallbacks})',{expandedEnemyIds:[],expandedPremiumEnemyArt:{}});
 for(const f of towerFloors.filter(f=>f.floor>=26&&f.floor<=30)){
  assert.equal(cards[f.id],`/art/card-${f.id}-collector.webp`);assert.equal(routes.battleArtPath('enemy',f.id),`/art/mob-${f.id}-premium.webp`);assert.equal(routes.battleEnemyFallbacks[f.id],`/art/mob-${f.id}-placeholder.svg`);
  const b=read('public'+routes.battleArtPath('enemy',f.id));assert.equal(b.subarray(8,12).toString(),'WEBP'); const chunk=b.subarray(12,16).toString();assert.ok((chunk==='VP8X'&&(b[20]&16))||(chunk==='VP8L'&&b[20]===47&&(b.readUInt32LE(21)&0x10000000)),'sprite must have alpha');
  const card=read('public'+cards[f.id]);assert.equal(card.subarray(8,12).toString(),'WEBP');assert.ok(read('public'+routes.battleEnemyFallbacks[f.id]).length>0);
 }
 assert.ok(app.includes('if(!Object.hasOwn(collectorTowerCards,floor.id))'));
});
