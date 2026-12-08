import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createHash} from 'node:crypto';
import {frontierAreas,frontierRewards} from '../src/frontier.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const app=read('public/app.js').toString(), server=read('src/server.mjs').toString();
const paths=runInNewContext(app.slice(app.indexOf('const expandedEnemyIds='),app.indexOf('const enemyAttackFx='))+'\n({battleArtPath,battleEnemyFallbacks,enemyCardArtPath})');
const enemies=frontierAreas.find(a=>a.id==='demon_trials').enemies;
for(const e of enemies)test(`${e.name}: canonical premium sprite, alpha, static HTTP registration and SVG fallback`,()=>{
 assert.equal(e.artStatus,'premium');const p=`/art/mob-${e.id}-premium.webp`, f=`/art/mob-${e.id}-placeholder.svg`;
 assert.equal(paths.battleArtPath('enemy',e.id),p);assert.equal(paths.enemyCardArtPath(e.id),p);assert.equal(paths.battleEnemyFallbacks[e.id],f);
 assert.ok(read('public'+f).length);const b=read('public'+p);assert.equal(b.toString('ascii',8,12),'WEBP');assert.ok(b.toString('ascii',12,16)==='VP8L'||(b.toString('ascii',12,16)==='VP8X'&&(b[20]&16)));
 assert.ok(server.includes(`'${p}': asset('${p.slice(1)}','image/webp')`)); assert.ok(server.includes(f));
});
test('All five sprites and matching collector cards are distinct',()=>{for(const type of ['mob','card']){const hashes=new Set(enemies.map(e=>createHash('sha256').update(read(`public/art/${type}-${e.id}-${type==='mob'?'premium':'collector'}.webp`)).digest('hex')));assert.equal(hashes.size,5);}});

const node=(tag,text,cls)=>({tag,text,cls,children:[],attrs:{},append(...children){this.children.push(...children)},setAttribute(k,v){this.attrs[k]=v},addEventListener(k,fn){(this.events??={})[k]=fn}});
const image=(src,alt,cls,fallback)=>({...node('img','',cls),src,alt,fallback});
test('Demon collector cards match combat identities and preserve the fallback when card loading fails',()=>{
 const {monsterPortrait}=runInNewContext(app.slice(app.indexOf('const collectorTowerCards='),app.indexOf('function renderExpandedAreaBoard('))+'\n({monsterPortrait})',{node,image});
 for(const e of enemies){const fallback=`/art/mob-${e.id}-placeholder.svg`;const p=monsterPortrait(image(`/art/mob-${e.id}-premium.webp`,e.name,'enemy',fallback),e.name,'encounter','demon_trials',e.role,e.id);assert.equal(p.children[3].src,`/art/card-${e.id}-collector.webp`);assert.equal(p.children[1].fallback,fallback);assert.ok(server.includes(p.children[3].src));p.children[3].events.load();assert.equal(p.attrs['data-collector-ready'],'true');p.children[3].events.error();assert.equal(p.attrs['data-collector-ready'],'false');}
 for(const id of ['obsidian_archon','unknown','__proto__'])assert.equal(monsterPortrait(image('/fallback','unknown','enemy'),'unknown','encounter','demon_trials','standard',id).children.length,3);
});

test('Demon Shard icon registered and integrated into earned notice',()=>{const p='/art/material-demon_shard.webp';assert.equal(read('public'+p).toString('ascii',8,12),'WEBP');assert.ok(server.includes(`'${p}': asset('${p.slice(1)}','image/webp')`));assert.ok(app.includes(`image('${p}','','demon-shard-icon')`));assert.ok(app.includes('Demon Shards earned:'));});
test('Demon collector card dimensions are 420×630 and original fallback retained',()=>{for(const e of enemies){const b=read(`public/art/card-${e.id}-collector.webp`);assert.equal(b.toString('ascii',12,16),'VP8 ');assert.deepEqual([b.readUInt16LE(26)&16383,b.readUInt16LE(28)&16383],[420,630]);}assert.ok(server.includes('/art/area-demon_trials-placeholder.svg'));assert.ok(server.includes('/art/area-demon_trials-premium.webp'));});
