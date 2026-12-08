import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createHash} from 'node:crypto';
import {advancedAbility} from '../src/progression.mjs';
import {advancedClassFor} from '../src/ascension.mjs';
import {frontierRewards} from '../src/frontier.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const app=read('public/app.js').toString();
const classes=['assassin','warrior','mage','ranger','necromancer','paladin'];
const paths=[...classes.map(c=>`/art/skill-${advancedAbility(c,70,{},advancedClassFor(c)).id}.webp`),'/art/gear-winter-sovereign-signet.webp'];
test('Each exclusive ability has dedicated canonical icon; skill tree, detail and hotbar use same route',()=>{
 const art=runInNewContext(app.slice(app.indexOf('const advancedAbilityArtFiles='),app.indexOf('const assassinPoseFiles'))+'\nadvancedAbilityArt');
 for(const [i,c] of classes.entries()){const a=advancedAbility(c,70,{},advancedClassFor(c));assert.equal(art(a.id),paths[i]);}
 for(const k of ['__proto__','constructor','unknown'])assert.equal(art(k),null);
 assert.match(app,/ability\.advancedClassId\?advancedAbilityArt\(ability.id\)/);assert.match(app,/art:advancedAbilityArt\(ascendant.id\)/);assert.match(app,/openDetail\(a.name,.*abilityArt\(tactical,a\)/);
 const hashes=new Set(paths.map(p=>{const b=read('public'+p);assert.equal(b.toString('ascii',8,12),'WEBP');return createHash('sha256').update(b).digest('hex')}));assert.equal(hashes.size,7);
});
test('Winter Sovereign signet art is stable through enhancement and buyback, legacy armor retains its own art',()=>{
 const node=(tag,text,cls)=>({tag,text,cls,children:[],append(...children){this.children.push(...children)}});const image=(src,alt,cls,fallback)=>({src,alt,cls,fallback});const {equipmentArt,towerRewardPreview}=runInNewContext(app.slice(app.indexOf('const equipmentArtFiles='),app.indexOf('function rewardFromTower('))+'\n({equipmentArt,towerRewardPreview})',{node,image});
 const item=frontierRewards.winter_crown;for(const v of [item,{...item,name:'+6 '+item.name,instanceId:'instance'},{...item,buybackId:'sold'}])for(const frame of ['sidebar-equipment-art-frame','inventory-item-art-frame','camp-detail-art']){const art=equipmentArt('ring',v.name,frame,v).children[0];assert.equal(art.src,paths[6]);assert.equal(art.fallback,'/art/gear-ring-premium.webp');}assert.equal(towerRewardPreview(item).children[0].children[0].src,paths[6]);assert.equal(equipmentArt('armor','plate','frame',{itemId:'frontier_winter_crown_plate'}).children[0].src,'/art/gear-winter-crown-plate.webp');assert.equal(equipmentArt('weapon','wrong','frame',item).children[0].src,'/art/gear-weapon-premium.webp');
});
import {cpSync,mkdtempSync,rmSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
test('Live HTTP serves all seven Ascendant assets with correct MIME and exact bytes',{timeout:30000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ashen-ember-art-'));let child;try{
 for(const part of ['src','public','migrations'])cpSync(new URL('../'+part,import.meta.url),join(dir,part),{recursive:true});const listener=createServer();listener.listen(0,'127.0.0.1');await once(listener,'listening');const port=listener.address().port;await new Promise(resolve=>listener.close(resolve));child=spawn(process.execPath,[join(dir,'src','server.mjs')],{env:{...process.env,ASHEN_LOCAL_PORT:String(port)},stdio:['ignore','pipe','pipe']});let output='';child.stdout.on('data',c=>output+=c);child.stderr.on('data',c=>output+=c);
 const origin=`http://127.0.0.1:${port}`;let ready=false;for(let i=0;i<100;i++){try{ready=(await fetch(origin+'/api/health')).ok;}catch{}if(ready||child.exitCode!==null)break;await delay(80);}assert.ok(ready,output);
 for(const p of paths){const res=await fetch(origin+p);assert.equal(res.status,200);assert.equal(res.headers.get('content-type'),'image/webp');assert.deepEqual(Buffer.from(await res.arrayBuffer()),read('public'+p));}
 assert.match(await(await fetch(origin+'/')).text(),/0\.9\.5-map\.62/);
 }finally{if(child&&child.exitCode===null){const done=once(child,'exit');child.kill();await done;}rmSync(dir,{recursive:true,force:true});}
});
