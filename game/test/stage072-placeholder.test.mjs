import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {expandedAreas} from '../src/expanded-areas.mjs';
const root=new URL('../',import.meta.url);
const read=p=>readFileSync(new URL(p,root),'utf8');
const app=read('public/app.js'),css=read('public/style.css'),server=read('src/server.mjs');

const premiumIds=new Set([
 'cinderback_boar','emberwing_harrier','blackbark_husk','briarhorn_stag','dreadmaw_bear',
 'fen_leech','rotspore_crawler','drowned_revenant','bogscale_basilisk','mirehide_behemoth',
 'ruin_skulker','ironbound_marauder','ashen_crossbowman','hexbound_sentry','ruinblade_captain',
 'needlewing_moth','bramble_gnasher','vinebound_horror','thornback_mantis','briarheart_colossus','barrow_wraith','crypt_scarab','bonebound_archer','sepulcher_knight','pale_castellan'
]);

test('expanded creatures use premium WebP where delivered and retain unique local placeholders for the rest',()=>{
 const ids=expandedAreas.flatMap(a=>a.enemies.map(e=>e.id));
 assert.equal(ids.length,25);assert.equal(new Set(ids).size,25);
 assert.equal(premiumIds.size,25);
 const fingerprints=new Set();
 for(const id of ids){
  const enemy=expandedAreas.flatMap(a=>a.enemies).find(e=>e.id===id);
  if(premiumIds.has(id)){
   const name=`mob-${id}-premium.webp`,bytes=readFileSync(new URL(`../public/art/${name}`,import.meta.url));
   assert.equal(enemy.artStatus,'premium',id);
   assert.equal(bytes.subarray(0,4).toString(),'RIFF');
   assert.equal(bytes.subarray(8,12).toString(),'WEBP');
   assert.ok(bytes.length>20000,`${name} should contain optimized premium artwork`);
   assert.ok(server.includes(`'/art/${name}': asset('art/${name}','image/webp')`),`${name} must be served locally`);
   const fallback=`mob-${id}-placeholder.svg`;assert.match(read(`public/art/${fallback}`),/<svg/);assert.ok(server.includes(`/art/${fallback}`));
  }else{
   const name=`mob-${id}-placeholder.svg`,svg=read(`public/art/${name}`);
   assert.equal(enemy.artStatus,'placeholder',id);
   assert.match(svg,/<svg[^>]+role="img"/);assert.match(svg,/temporary placeholder art/i);
   assert.match(svg,/FIELD PLACEHOLDER/);assert.ok(statSync(new URL(`../public/art/${name}`,import.meta.url)).size>1800);
   assert.ok(server.includes(`'/art/${name}': asset('art/${name}','image/svg+xml; charset=utf-8')`),`${name} must be served locally`);
   fingerprints.add(svg);
  }
 }
 assert.equal(fingerprints.size,0,'no expanded creature is marked as placeholder');
 assert.ok(read('public/art/mob-placeholder-fallback.svg').includes('CREATURE ART PENDING'));
});

test('Stage 07.2 supplies five distinct local environment placeholders',()=>{
 const areas=['blackened_treeline','drowned_hollow','fallen_ruins','briars_and_bone','forgotten_barrow'];
 for(const id of areas){
  const name=`area-${id}-placeholder.svg`,svg=read(`public/art/${name}`);
  assert.match(svg,/<svg/);assert.match(svg,/temporary battlefield environment/);
  assert.ok(server.includes(`'/art/${name}': asset('art/${name}','image/svg+xml; charset=utf-8')`));
  assert.ok(css.includes(`data-area-id="${id}"`));
  if(areas.includes(id)){
   const premium=`area-${id}-premium.webp`;
   assert.ok(statSync(new URL(`../public/art/${premium}`,import.meta.url)).size>20000);
   assert.ok(server.includes(`'/art/${premium}': asset('art/${premium}','image/webp')`));
  }
 }
});

test('expanded encounters are enabled by the local server and placeholder status is exposed to the UI',()=>{
 assert.ok(server.includes('createCombat(db,{expandedEnabled:true,fairPlay:true})'));
 assert.ok(app.includes('expandedEnemyIds'));
 assert.ok(app.includes('TEMPORARY ART · PREMIUM ARTWORK PENDING'));
 assert.match(app,/expandedPremiumEnemyArt/);
 assert.match(app,/expandedPremiumEnemyArt\[id\]\?\?`mob-\$\{id\}-placeholder\.svg`/);
 assert.ok(app.includes("node('small','TEMPORARY ART','battle-placeholder-label')"));
 assert.ok(app.includes('if(e?.areaId)battlefield.dataset.areaId=e.areaId'));
 assert.ok(app.includes('...(data.expanded?.beyond?.areas??[])].find(a=>a.id===e.areaId)'));
 assert.equal(expandedAreas.flatMap(area=>area.enemies).filter(enemy=>enemy.artStatus==='premium').length,25);
 assert.equal(expandedAreas.flatMap(area=>area.enemies).filter(enemy=>enemy.artStatus==='placeholder').length,0);
});

test('new enemy cards and battlefield actors share each creature placeholder asset',()=>{
 assert.match(app,/const expandedPremiumEnemyArt=Object\.freeze/);
 assert.match(app,/expandedPremiumEnemyArt\[id\]\?\?`mob-\$\{id\}-placeholder\.svg`/);
 assert.match(app,/const towerEnemyArt=Object\.freeze/);
 assert.match(app,/const battleEnemySceneFiles=Object\.freeze\(\{\.\.\.battleEnemyFiles\}\)/);
 assert.match(app,/image\(enemyCardArtPath\(m\.id\),`\$\{m\.name\} creature artwork`/);
 assert.match(app,/function makeBattleActor/);
 assert.match(css,/\.expanded-enemy-art/);
 assert.match(css,/\.battle-placeholder-label/);
});
