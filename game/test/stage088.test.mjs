import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {towerFloors} from '../src/tower.mjs';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
test('all ten Tower enemies have unique local WebP cutouts and fallbacks in cards and battles',()=>{
 const app=read('public/app.js'),server=read('src/server.mjs');
 assert.match(app,/towerEnemyIds.map\(id=>\[id,`mob-\$\{id\}-premium\.webp`\]\)/);
 assert.match(app,/\.\.\.towerEnemyArt/);assert.match(app,/enemyCardArtPath\(floor.id\)/);
 for(const floor of towerFloors.slice(0,10)){const name=`mob-${floor.id}-premium.webp`;const bytes=readFileSync(new URL('../public/art/'+name,import.meta.url));assert.equal(bytes.toString('ascii',8,12),'WEBP');assert.ok(server.includes('/art/'+name));assert.ok(server.includes('/art/mob-'+floor.id+'-placeholder.svg'));}
});
test('premium map keeps dynamic progress, fallback coordinates and real navigation',()=>{const app=read('public/app.js'),css=read('public/style.css'),server=read('src/server.mjs');assert.match(app,/ashen-wilds-travel-map-premium.webp/);assert.match(app,/a.completed\}\/5/);assert.match(app,/map.classList.remove\('premium-map'\)/);assert.match(css,/premium-map .map-marker-tower/);assert.match(server,/ashen-wilds-travel-map-premium.webp/);assert.match(app,/map-next-encounter/);assert.match(app,/realm-guide-rarity/);assert.match(app,/item.equipped\?'Unequip to sell'/);assert.match(app,/sell\.disabled=item\.equipped\|\|activeEncounter/);});
