import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createHash} from 'node:crypto';
import {frontierAreas} from '../src/frontier.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
test('Fissures sprites route to five distinct alpha WebPs with original SVG fallbacks',()=>{
 const app=read('public/app.js').toString();
 const paths=runInNewContext(app.slice(app.indexOf('const expandedEnemyIds='),app.indexOf('const enemyAttackFx='))+'\n({battleArtPath,battleEnemyFallbacks,enemyCardArtPath})');
 const hashes=new Set();
 for(const e of frontierAreas.find(a=>a.id==='ashen_fissures').enemies){
  assert.equal(e.artStatus,'premium');const p=`/art/mob-${e.id}-premium.webp`;
  assert.equal(paths.battleArtPath('enemy',e.id),p);assert.equal(paths.enemyCardArtPath(e.id),p);
  const f=paths.battleEnemyFallbacks[e.id];assert.equal(f,`/art/mob-${e.id}-placeholder.svg`);assert.ok(read('public'+f).length);
  const b=read('public'+p);assert.equal(b.toString('ascii',8,12),'WEBP');assert.ok(b.toString('ascii',12,16)==='VP8L'||(b.toString('ascii',12,16)==='VP8X'&&(b[20]&16)));hashes.add(createHash('sha256').update(b).digest('hex'));
 }
 assert.equal(hashes.size,5);
});
