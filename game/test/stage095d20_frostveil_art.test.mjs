import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createHash} from 'node:crypto';
import {frontierAreas,frontierSnapshot} from '../src/frontier.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const app=read('public/app.js').toString();
const area=frontierAreas[0];
function node(tag,text,cls=''){return {tag,text,cls,children:[],dataset:{},classList:{add(){}},append(...children){this.children.push(...children)},setAttribute(){},addEventListener(){}}}
test('Frostveil premium battle and card art resolve to five distinct transparent WebPs, with legacy fallback and no temporary labels',()=>{
 const code=app.slice(app.indexOf('const expandedEnemyIds='),app.indexOf('const enemyAttackFx='))+'\n'+app.slice(app.indexOf('function makeBattleActor('),app.indexOf('function damageFrom('));
 const render=runInNewContext(code+'\n({battleArtPath,enemyCardArtPath,battleEnemyFallbacks,makeBattleActor})',{node,image:(src,alt,cls,fallback)=>Object.assign(node('img',alt,cls),{src,fallback})});
 const hashes=new Set();
 for(const e of area.enemies){const name=`mob-${e.id}-premium.webp`,path='/art/'+name,b=read('public/art/'+name);assert.equal(e.artStatus,'premium');assert.equal(b.toString('ascii',8,12),'WEBP');assert.ok(b.includes(Buffer.from('ALPH')));hashes.add(createHash('sha256').update(b).digest('hex'));assert.equal(render.battleArtPath('enemy',e.id),path);assert.equal(render.enemyCardArtPath(e.id),path);assert.equal(render.battleEnemyFallbacks[e.id],`/art/mob-${e.id}-placeholder.svg`);for(const status of ['active','victory','defeat','fled']){const a=render.makeBattleActor('enemy',e.id,e.name,e.name,'idle','none',status);assert.equal(a.children[0].src,path);assert.equal(a.children[0].fallback,render.battleEnemyFallbacks[e.id]);assert.ok(!a.children.some(c=>c.text==='TEMPORARY ART'));}}
 assert.equal(hashes.size,5);
});
test('Frontier snapshot advertises premium art, preserves sequential gates and reward identity',()=>{
 const db={prepare(sql){return sql.startsWith('SELECT id,level,class_id')?{get:()=>({id:'sample',level:24,class_id:'assassin'})}:(sql.includes('character_ascension_quests')||sql.includes('sqlite_master'))?{get:()=>undefined}:{all:()=>[]}}};
 const s=frontierSnapshot(db,'sample',true,null);assert.ok(s.eligible);assert.deepEqual(s.areas[0].enemies.map(e=>e.status),['available','locked','locked','locked','locked']);assert.ok(s.areas[0].enemies.every(e=>!('minLevel' in e)));assert.ok(s.areas[0].enemies.every(e=>!e.placeholderArt&&e.artStatus==='premium'));assert.equal(s.areas[0].enemies[2].reward.itemId,'frontier_glasswing_signet');assert.equal(s.areas[0].enemies[4].reward.itemId,'frontier_regent_bulwark');assert.ok(!frontierSnapshot(db,'sample',false,null).eligible);
});
