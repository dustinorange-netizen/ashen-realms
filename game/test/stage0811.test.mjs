import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
test('Forgotten Barrow local artwork is available for the area board, encounter and hunt',()=>{
 const name='area-forgotten_barrow-premium.webp', bytes=readFileSync(new URL('../public/art/'+name,import.meta.url));
 assert.equal(bytes.toString('ascii',8,12),'WEBP');assert.ok(bytes.length>20000);
 assert.ok(read('src/server.mjs').includes(`/art/${name}`));
 assert.match(read('public/style.css'),/data-area-id="forgotten_barrow"[^}]*area-forgotten_barrow-premium.webp[^}]*area-forgotten_barrow-placeholder.svg/);
 assert.match(read('public/app.js'),/area-\$\{area.id\}-premium.webp[\s\S]*area-\$\{area.id\}-placeholder.svg/);
 assert.match(read('public/app.js'),/else if\(huntContract\)battlefield.dataset.areaId=huntContract.areaId/);
});
test('Tower victory banner reports actual gear grant events rather than hardcoded milestone claims',()=>{
 const app=read('public/app.js');const board=app.slice(app.indexOf('function renderTowerBoard('),app.indexOf('function renderWorldMap('));
 assert.match(board,/lastEvents\?\.find\(line=>line.startsWith\('Tower cache secured: '\)\)/);
 assert.doesNotMatch(board,/Ashglass Edge earned|Gilded Visor earned|Wardenplate earned|Ascendant Striders earned/);
});
