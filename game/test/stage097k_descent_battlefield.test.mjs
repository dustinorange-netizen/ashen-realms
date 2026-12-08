import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {frontierAreas} from '../src/frontier.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const path='/art/area-obsidian_descent-premium.webp',fallback='/art/area-obsidian_descent-placeholder.svg';
test('Descent dedicated landscape is opaque, high-resolution and approximately 16:9',()=>{
 const b=read('public'+path);assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');assert.equal(b.readUInt32LE(4)+8,b.length);
 assert.equal(b.toString('ascii',12,16),'VP8 ');assert.deepEqual([...b.subarray(23,26)],[157,1,42]);
 const w=b.readUInt16LE(26)&16383,h=b.readUInt16LE(28)&16383;assert.ok(w>=1600&&h>=900);assert.ok(Math.abs(w/h-16/9)<.01);
});
test('Descent art is shared by battle, board and map destination, with original fallback',()=>{
 const css=read('public/style.css').toString(),app=read('public/app.js').toString(),server=read('src/server.mjs').toString();
 const battle=css.match(/\.battlefield\[data-area-id="obsidian_descent"\]\{[^}]+\}/)?.[0];assert.ok(battle?.includes(path)&&battle.includes(fallback)&&battle.includes('background-size:cover'));
 assert.ok(app.includes("'winter_citadel','ashen_fissures','obsidian_descent','abyssal_gate','demon_trials'].includes(area.id)"));assert.ok(app.includes('`/art/area-${area.id}-premium.webp`'));assert.ok(app.includes('`/art/area-${area.id}-placeholder.svg`'));
 assert.ok(app.includes('`/art/area-${a.id}-premium.webp`'));assert.ok(app.includes('`/art/area-${a.id}-placeholder.svg`'));assert.ok(app.includes('battlefield.dataset.areaId=e.areaId'));
 assert.ok(server.includes(`'${path}': asset('${path.slice(1)}','image/webp')`));assert.ok(server.includes(fallback));assert.ok(read('public'+fallback).length);
 assert.equal(frontierAreas.find(a=>a.id==='obsidian_descent').enemies.filter(e=>e.artStatus==='premium').length,5);
});
test('Release footer and both client cache keys agree with package version',()=>{
 const v=JSON.parse(read('package.json')).version,html=read('public/index.html').toString();assert.equal(v,'0.9.5-map.62');assert.ok(html.includes(`LOCAL BUILD ${v}`));assert.ok(html.includes('/style.css?v=095map62'));assert.ok(html.includes('/app.js?v=095map62'));
});
