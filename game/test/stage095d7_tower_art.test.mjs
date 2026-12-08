import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,cpSync,mkdtempSync,rmSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createHash} from 'node:crypto';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {once} from 'node:events';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {setTimeout as delay} from 'node:timers/promises';
import {towerFloors} from '../src/tower.mjs';
import {routeNodes} from '../src/route.mjs';
import {expandedAreas} from '../src/expanded-areas.mjs';
import {frontierAreas} from '../src/frontier.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const app=read('public/app.js').toString();
const filename=id=>`mob-${id}-premium.webp`;
const bytes=id=>read('public/art/'+filename(id));
test('All 35 canonical Tower floors resolve to their unique premium card and battle art, with legacy fallbacks',()=>{
 const code=app.slice(app.indexOf('const expandedEnemyArt='),app.indexOf('const enemyAttackFx='));
 const paths=runInNewContext(code+'\n({battleArtPath,enemyCardArtPath,battleEnemyFallbacks})',{expandedEnemyIds:[],expandedPremiumEnemyArt:{}});
 assert.equal(towerFloors.slice(0,35).length,35);
 const unique=new Set();
 for(const f of towerFloors.slice(0,35)){const path='/art/'+filename(f.id);assert.equal(paths.enemyCardArtPath(f.id),path);assert.equal(paths.battleArtPath('enemy',f.id),path);assert.equal(paths.battleEnemyFallbacks[f.id],`/art/mob-${f.id}-placeholder.svg`);const b=bytes(f.id);assert.equal(b.toString('ascii',8,12),'WEBP');unique.add(createHash('sha256').update(b).digest('hex'));}
 assert.equal(unique.size,35);
});
test('Live HTTP serves exact premium battle and collector artwork bytes and correct content types',{timeout:30000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ashen-tower-complete-'));let child;
 try{for(const part of ['src','public','migrations'])cpSync(new URL('../'+part,import.meta.url),join(dir,part),{recursive:true});const socket=createServer();socket.listen(0,'127.0.0.1');await once(socket,'listening');const port=socket.address().port;await new Promise(r=>socket.close(r));child=spawn(process.execPath,[join(dir,'src','server.mjs')],{env:{...process.env,ASHEN_LOCAL_PORT:String(port)},stdio:['ignore','pipe','pipe']});let output='';child.stdout.on('data',c=>output+=c);child.stderr.on('data',c=>output+=c);const origin=`http://127.0.0.1:${port}`;let ready=false;for(let i=0;i<100;i++){try{ready=(await fetch(origin+'/api/health')).ok;}catch{}if(ready||child.exitCode!==null)break;await delay(80);}assert.ok(ready,output);
 for(const f of [...towerFloors.slice(0,35),...frontierAreas.flatMap(a=>a.enemies).filter(e=>e.artStatus==='premium')]){const r=await fetch(`${origin}/art/${filename(f.id)}`);assert.equal(r.status,200,f.name);assert.equal(r.headers.get('content-type'),'image/webp');assert.deepEqual(Buffer.from(await r.arrayBuffer()),bytes(f.id));}
 for(const f of [...towerFloors.slice(0,35),...routeNodes.map(n=>({id:n.enemyId,name:n.title})),...expandedAreas.flatMap(a=>a.enemies),...frontierAreas.flatMap(a=>a.enemies).filter(e=>e.artStatus==='premium')]){const name=`card-${f.id}-collector.webp`;const b=read('public/art/'+name);assert.equal(b.toString('ascii',8,12),'WEBP');const r=await fetch(`${origin}/art/${name}`);assert.equal(r.status,200,f.name);assert.equal(r.headers.get('content-type'),'image/webp');assert.deepEqual(Buffer.from(await r.arrayBuffer()),b);}
 for(const f of frontierAreas.flatMap(a=>a.enemies).filter(e=>e.artStatus==='placeholder')){const name=`mob-${f.id}-placeholder.svg`;const r=await fetch(`${origin}/art/${name}`);assert.equal(r.status,200,f.name);assert.match(r.headers.get('content-type'),/^image\/svg\+xml/);assert.deepEqual(Buffer.from(await r.arrayBuffer()),read('public/art/'+name));}
 for(const file of ['gear-frostbound-pendant.webp','gear-dreadlord-signet.webp','gear-regents-bane.webp']){const r=await fetch(origin+'/art/'+file);assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),'image/webp');assert.deepEqual(Buffer.from(await r.arrayBuffer()),read('public/art/'+file));}
 const glacier=await fetch(origin+'/art/area-glacial_basin-placeholder.svg');assert.equal(glacier.status,200);assert.match(glacier.headers.get('content-type'),/^image\/svg\+xml/);assert.deepEqual(Buffer.from(await glacier.arrayBuffer()),read('public/art/area-glacial_basin-placeholder.svg'));
 }finally{if(child&&child.exitCode===null){const done=once(child,'exit');child.kill();await done;}rmSync(dir,{recursive:true,force:true});}
});

test('Glacier battle art resolves to five unique premium sprites with legacy fallbacks',()=>{
 const paths=runInNewContext(app.slice(app.indexOf('const expandedEnemyIds='),app.indexOf('const enemyAttackFx='))+'\n({battleArtPath,enemyCardArtPath,battleEnemyFallbacks})');
 const unique=new Set();for(const e of frontierAreas[1].enemies){assert.equal(e.artStatus,'premium');assert.equal(paths.battleArtPath('enemy',e.id),'/art/'+filename(e.id));assert.equal(paths.enemyCardArtPath(e.id),'/art/'+filename(e.id));assert.equal(paths.battleEnemyFallbacks[e.id],`/art/mob-${e.id}-placeholder.svg`);unique.add(createHash('sha256').update(bytes(e.id)).digest('hex'));}assert.equal(unique.size,5);
});

test('Citadel battle art resolves to five unique premium sprites with legacy fallbacks',()=>{
 const paths=runInNewContext(app.slice(app.indexOf('const expandedEnemyIds='),app.indexOf('const enemyAttackFx='))+'\n({battleArtPath,enemyCardArtPath,battleEnemyFallbacks})');
 const unique=new Set();for(const e of frontierAreas[2].enemies){assert.equal(e.artStatus,'premium');assert.equal(paths.battleArtPath('enemy',e.id),'/art/'+filename(e.id));assert.equal(paths.enemyCardArtPath(e.id),'/art/'+filename(e.id));assert.equal(paths.battleEnemyFallbacks[e.id],`/art/mob-${e.id}-placeholder.svg`);unique.add(createHash('sha256').update(bytes(e.id)).digest('hex'));}assert.equal(unique.size,5);
});
