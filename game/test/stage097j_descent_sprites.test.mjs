import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createHash} from 'node:crypto';
import {frontierAreas} from '../src/frontier.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const app=read('public/app.js').toString(), server=read('src/server.mjs').toString();
const paths=runInNewContext(app.slice(app.indexOf('const expandedEnemyIds='),app.indexOf('const enemyAttackFx='))+'\n({battleArtPath,battleEnemyFallbacks,enemyCardArtPath})');
const enemies=frontierAreas.find(a=>a.id==='obsidian_descent').enemies;
for(const e of enemies)test(`${e.name}: canonical premium sprite, alpha, static HTTP registration and SVG fallback`,()=>{
 assert.equal(e.artStatus,'premium');const p=`/art/mob-${e.id}-premium.webp`, f=`/art/mob-${e.id}-placeholder.svg`;
 assert.equal(paths.battleArtPath('enemy',e.id),p);assert.equal(paths.enemyCardArtPath(e.id),p);assert.equal(paths.battleEnemyFallbacks[e.id],f);
 assert.ok(read('public'+f).length);const b=read('public'+p);assert.equal(b.toString('ascii',8,12),'WEBP');assert.ok(b.toString('ascii',12,16)==='VP8L'||(b.toString('ascii',12,16)==='VP8X'&&(b[20]&16)));
 assert.ok(server.includes(`'${p}': asset('${p.slice(1)}','image/webp')`)); assert.ok(server.includes(f));
});
test('All five sprites and matching collector cards are distinct',()=>{for(const type of ['mob','card']){const hashes=new Set(enemies.map(e=>createHash('sha256').update(read(`public/art/${type}-${e.id}-${type==='mob'?'premium':'collector'}.webp`)).digest('hex')));assert.equal(hashes.size,5);}});
