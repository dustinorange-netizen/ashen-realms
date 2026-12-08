import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {towerFloors} from '../src/tower.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
test('Eternal Summit collector cards use canonical IDs and all five battle sprites retain alpha and SVG fallback',()=>{
 const app=read('public/app.js').toString();
 const cards=runInNewContext(app.slice(app.indexOf('const collectorTowerCards='),app.indexOf('const collectorIntroCards='))+'\ncollectorTowerCards');
 const routes=runInNewContext(app.slice(app.indexOf('const expandedEnemyArt='),app.indexOf('const enemyAttackFx='))+'\n({battleArtPath,battleEnemyFallbacks})',{expandedEnemyIds:[],expandedPremiumEnemyArt:{}});
 for(const f of towerFloors.filter(f=>f.floor>=46&&f.floor<=50)){
  assert.equal(cards[f.id],`/art/card-${f.id}-collector.webp`);assert.equal(routes.battleArtPath('enemy',f.id),`/art/mob-${f.id}-premium.webp`);assert.equal(routes.battleEnemyFallbacks[f.id],`/art/mob-${f.id}-placeholder.svg`);
  const b=read('public'+routes.battleArtPath('enemy',f.id));assert.equal(b.subarray(8,12).toString(),'WEBP');const chunk=b.subarray(12,16).toString();assert.ok((chunk==='VP8X'&&(b[20]&16))||(chunk==='VP8L'&&b[20]===47&&(b.readUInt32LE(21)&0x10000000)),'sprite alpha required');
  const card=read('public'+cards[f.id]);assert.equal(card.subarray(8,12).toString(),'WEBP');assert.ok(read('public'+routes.battleEnemyFallbacks[f.id]).length>0);
 }
 assert.ok(app.includes('if(!Object.hasOwn(collectorTowerCards,floor.id))'));
});

import {towerFloorRewards} from '../src/tower.mjs';
import {createHash} from 'node:crypto';
test('Eternal Striders and Monarch’s Legacy illustrations follow stable item identities in equipment, inventory, reward and buyback views',()=>{
 const app=read('public/app.js').toString();
 const node=(tag,text,cls)=>({tag,text,cls,children:[],append(...children){this.children.push(...children)}});
 const image=(src,alt,cls,fallback)=>({src,alt,cls,fallback});
 const {equipmentArt,towerRewardPreview}=runInNewContext(app.slice(app.indexOf('const equipmentArtFiles='),app.indexOf('function rewardFromTower('))+'\n({equipmentArt,towerRewardPreview})',{node,image});
 const cases=[[48,'eternal-striders'],[50,'monarchs-legacy']];const hashes=new Set();
 for(const [floor,file] of cases){const item=towerFloorRewards[floor],path=`/art/gear-${file}.webp`,bytes=read('public'+path);assert.equal(bytes.toString('ascii',8,12),'WEBP');hashes.add(createHash('sha256').update(bytes).digest('hex'));assert.ok(read('src/server.mjs').toString().includes(path));
 for(const variant of [item,{...item,name:'+5 '+item.name,instanceId:'eq'},{...item,buybackId:'sold'}])for(const frame of ['sidebar-equipment-art-frame','inventory-item-art-frame','camp-detail-art']){const art=equipmentArt(item.slot,item.name,frame,variant).children[0];assert.equal(art.src,path);assert.equal(art.fallback,`/art/gear-${item.slot}-premium.webp`);}
 assert.equal(towerRewardPreview(item).children[0].children[0].src,path);const wrong=item.slot==='weapon'?'ring':'weapon';assert.equal(equipmentArt(wrong,item.name,'frame',item).children[0].src,`/art/gear-${wrong}-premium.webp`);}
 assert.equal(hashes.size,2);
});

import {cpSync,mkdtempSync,rmSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
test('Live HTTP serves all twelve Eternal Summit assets with correct MIME and exact bytes',{timeout:30000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ashen-ember-art-'));let child;try{
 for(const part of ['src','public','migrations'])cpSync(new URL('../'+part,import.meta.url),join(dir,part),{recursive:true});const listener=createServer();listener.listen(0,'127.0.0.1');await once(listener,'listening');const port=listener.address().port;await new Promise(resolve=>listener.close(resolve));child=spawn(process.execPath,[join(dir,'src','server.mjs')],{env:{...process.env,ASHEN_LOCAL_PORT:String(port)},stdio:['ignore','pipe','pipe']});let output='';child.stdout.on('data',c=>output+=c);child.stderr.on('data',c=>output+=c);
 const origin=`http://127.0.0.1:${port}`;let ready=false;for(let i=0;i<100;i++){try{ready=(await fetch(origin+'/api/health')).ok;}catch{}if(ready||child.exitCode!==null)break;await delay(80);}assert.ok(ready,output);
 for(const p of [...towerFloors.filter(f=>f.floor>=46&&f.floor<=50).flatMap(f=>[`/art/mob-${f.id}-premium.webp`,`/art/card-${f.id}-collector.webp`]),'/art/gear-eternal-striders.webp','/art/gear-monarchs-legacy.webp']){const res=await fetch(origin+p);assert.equal(res.status,200);assert.equal(res.headers.get('content-type'),'image/webp');assert.deepEqual(Buffer.from(await res.arrayBuffer()),read('public'+p));}
 assert.match(await(await fetch(origin+'/')).text(),/0\.9\.5-map\.62/);
 }finally{if(child&&child.exitCode===null){const done=once(child,'exit');child.kill();await done;}rmSync(dir,{recursive:true,force:true});}
});
