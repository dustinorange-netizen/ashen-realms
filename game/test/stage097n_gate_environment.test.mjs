import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {frontierAreas} from '../src/frontier.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const path='/art/area-abyssal_gate-premium.webp',fallback='/art/area-abyssal_gate-placeholder.svg';
function size(b){assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');assert.equal(b.readUInt32LE(4)+8,b.length);assert.equal(b.toString('ascii',12,16),'VP8 ');assert.deepEqual([...b.subarray(23,26)],[157,1,42]);return [b.readUInt16LE(26)&16383,b.readUInt16LE(28)&16383];}
test('Dedicated Gate battlefield has opaque 1672×941 WebP dimensions',()=>assert.deepEqual(size(read('public'+path)),[1672,941]));
test('Gate map, board, battlefield and portrait paths share dedicated art and original fallback',()=>{const css=read('public/style.css').toString(),app=read('public/app.js').toString(),server=read('src/server.mjs').toString();for(const selector of [/\.battlefield\[data-area-id="abyssal_gate"\]\{[^}]+\}/,/\.monster-card \.monster-portrait\[data-card-scene="abyssal_gate"\]\{[^}]+\}/]){const rule=css.match(selector)?.[0];assert.ok(rule?.includes(path)&&rule.includes(fallback));assert.ok(rule.indexOf(path)<rule.indexOf(fallback));}assert.ok(app.includes("'obsidian_descent','abyssal_gate','demon_trials'].includes(area.id)"));assert.ok(app.includes('`/art/area-${a.id}-premium.webp`'));for(const x of ['a','area'])assert.ok(app.includes('`/art/area-${'+x+'.id}-placeholder.svg`'));assert.ok(server.includes(`'${path}': asset('${path.slice(1)}','image/webp')`));assert.ok(server.includes(fallback));assert.ok(read('public'+fallback).length);});
test('All five final Gate collector cards are opaque 420×630 WebP',()=>{for(const e of frontierAreas.find(a=>a.id==='abyssal_gate').enemies)assert.deepEqual(size(read(`public/art/card-${e.id}-collector.webp`)),[420,630]);});
