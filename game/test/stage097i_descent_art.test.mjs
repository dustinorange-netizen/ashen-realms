import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createHash} from 'node:crypto';
import {frontierAreas,frontierRewards} from '../src/frontier.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const app=read('public/app.js').toString(),css=read('public/style.css').toString();
const area=frontierAreas.find(a=>a.id==='obsidian_descent');
const paths=['/art/area-obsidian_descent-premium.webp',...area.enemies.map(e=>`/art/card-${e.id}-collector.webp`),'/art/gear-voidglass-heart.webp','/art/gear-archon-treads.webp'];
const node=(tag,text,cls)=>({tag,text,cls,children:[],attrs:{},append(...children){this.children.push(...children)},setAttribute(k,v){this.attrs[k]=v},addEventListener(k,fn){(this.events??={})[k]=fn}});
const image=(src,alt,cls,fallback)=>({...node('img','',cls),src,alt,fallback});
test('Descent cards and environment are distinct canonical assets with matching premium battle sprites',()=>{
 const hashes=new Set();for(const path of paths){const b=read('public'+path);assert.equal(b.toString('ascii',8,12),'WEBP');hashes.add(createHash('sha256').update(b).digest('hex'));}assert.equal(hashes.size,8);
 const {monsterPortrait}=runInNewContext(app.slice(app.indexOf('const collectorTowerCards='),app.indexOf('function renderExpandedAreaBoard('))+'\n({monsterPortrait})',{node,image});
 for(const e of area.enemies){assert.equal(e.artStatus,'premium');const fallback=`/art/mob-${e.id}-placeholder.svg`;assert.ok(read('public'+fallback).length);const p=monsterPortrait(image(`/art/mob-${e.id}-premium.webp`,e.name,'enemy',fallback),e.name,'encounter',area.id,e.role,e.id);assert.equal(p.children[3].src,`/art/card-${e.id}-collector.webp`);assert.equal(p.children[1].src,`/art/mob-${e.id}-premium.webp`);assert.equal(p.children[1].fallback,fallback);p.children[3].events.load();assert.equal(p.attrs['data-collector-ready'],'true');p.children[3].events.error();assert.equal(p.attrs['data-collector-ready'],'false');}
 for(const id of ['winter_crown','unknown','__proto__'])assert.equal(monsterPortrait(image('/fallback','unknown','enemy'),'unknown','encounter',area.id,'standard',id).children.length,3);
 assert.match(css,/battlefield\[data-area-id="obsidian_descent"\][^}]*area-obsidian_descent-premium\.webp[^}]*area-obsidian_descent-placeholder\.svg/);assert.ok(app.includes("'winter_citadel','ashen_fissures','obsidian_descent','abyssal_gate','demon_trials'].includes(area.id)"));assert.ok(app.includes('`/art/area-${a.id}-premium.webp`'));
});
test('Both Legendary Descent item illustrations retain stable IDs and slot fallbacks',()=>{
 const {equipmentArt,towerRewardPreview}=runInNewContext(app.slice(app.indexOf('const equipmentArtFiles='),app.indexOf('function rewardFromTower('))+'\n({equipmentArt,towerRewardPreview})',{node,image});for(const [e,path] of [[frontierRewards.voidglass_matriarch,paths[6]],[frontierRewards.obsidian_archon,paths[7]]]){for(const item of [e,{...e,name:'+8 '+e.name,instanceId:'eq'},{...e,buybackId:'sold'}])for(const frame of ['sidebar-equipment-art-frame','inventory-item-art-frame','camp-detail-art']){const art=equipmentArt(e.slot,e.name,frame,item).children[0];assert.equal(art.src,path);assert.equal(art.fallback,`/art/gear-${e.slot}-premium.webp`);}assert.equal(towerRewardPreview(e).children[0].children[0].src,path);assert.equal(equipmentArt('weapon',e.name,'frame',e).children[0].src,'/art/gear-weapon-premium.webp');}
});
import {cpSync,mkdtempSync,rmSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
test('Live HTTP serves all thirteen Obsidian Descent assets with correct MIME and exact bytes',{timeout:30000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ashen-ember-art-'));let child;try{
 for(const part of ['src','public','migrations'])cpSync(new URL('../'+part,import.meta.url),join(dir,part),{recursive:true});const listener=createServer();listener.listen(0,'127.0.0.1');await once(listener,'listening');const port=listener.address().port;await new Promise(resolve=>listener.close(resolve));child=spawn(process.execPath,[join(dir,'src','server.mjs')],{env:{...process.env,ASHEN_LOCAL_PORT:String(port)},stdio:['ignore','pipe','pipe']});let output='';child.stdout.on('data',c=>output+=c);child.stderr.on('data',c=>output+=c);
 const origin=`http://127.0.0.1:${port}`;let ready=false;for(let i=0;i<100;i++){try{ready=(await fetch(origin+'/api/health')).ok;}catch{}if(ready||child.exitCode!==null)break;await delay(80);}assert.ok(ready,output);
 for(const p of [...paths,...area.enemies.map(e=>`/art/mob-${e.id}-premium.webp`)]){const res=await fetch(origin+p);assert.equal(res.status,200);assert.equal(res.headers.get('content-type'),'image/webp');assert.deepEqual(Buffer.from(await res.arrayBuffer()),read('public'+p));}
 assert.match(await(await fetch(origin+'/')).text(),/0\.9\.5-map\.62/);
 }finally{if(child&&child.exitCode===null){const done=once(child,'exit');child.kill();await done;}rmSync(dir,{recursive:true,force:true});}
});
