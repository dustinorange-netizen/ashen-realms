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
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const app=read('public/app.js'),css=read('public/style.css'),server=read('src/server.mjs');
const ids=['warrior','mage','ranger','necromancer','paladin'];
const digest=b=>createHash('sha256').update(b).digest('hex');
const asset=id=>readFileSync(new URL(`../public/art/hero-${id}-battle.webp`,import.meta.url));
test('Five distinct local transparent WebP sprites are explicitly allowlisted; old cutouts retained',()=>{
 const hashes=new Set();for(const id of ids){const b=asset(id);assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');assert.ok(b.length>20000);assert.equal(b.toString('ascii',12,16),'VP8L');assert.ok((b[24]&16)!==0,'lossless WebP alpha flag');hashes.add(digest(b));assert.ok(server.includes(`'/art/hero-${id}-battle.webp': asset('art/hero-${id}-battle.webp','image/webp')`));assert.match(read(`public/art/hero-${id}-cutout.svg`),/<svg[\s>]/);}
 assert.equal(hashes.size,5);
});
function el(tag,text,cls=''){return {tag,text,cls,children:[],dataset:{},attrs:{},listeners:{},isConnected:true,classList:{add(){}},append(...children){this.children.push(...children);},setAttribute(k,v){this.attrs[k]=v;},addEventListener(k,v){this.listeners[k]=v;}};}
test('All five premium battle classes use genuine pose sequences and static premium fallbacks; Assassin remains separate',()=>{
 const context={node:el,image:(src,alt,cls,fallback)=>Object.assign(el('img',alt,cls),{src,fallback}),battleEnemyFallbacks:{},expandedEnemyIds:[],expandedPremiumEnemyArt:{},makeAssassinPose:()=>el('img','assassin','assassin-pose'),returnAssassinToIdle(){},window:{matchMedia:()=>({matches:false})}};
 // Only the exact declarations needed by the isolated renderer.
 const hero=app.slice(app.indexOf('const battleHeroFiles ='),app.indexOf('const premiumBasicFx='));
 const path=app.slice(app.indexOf('const battleArtPath='),app.indexOf('const enemyCardArtPath='));
 const fn=app.slice(app.indexOf('function makeWarriorPose('),app.indexOf('function damageFrom('));
 const make=runInNewContext(hero+path+fn+'\nmakeBattleActor',context);
 for(const id of ids){for(const motion of ['attack','ability','combo']){const actor=make('hero',id,'hero','Hero',motion,'none','active',true);const sprite=actor.children[0];assert.match(sprite.src,new RegExp(`/art/hero-${id}-[^?]+\\.png\\?play=`));assert.equal(sprite.fallback,`/art/hero-${id}-battle.webp`);assert.equal(sprite.dataset.keyframes,'true');assert.equal(sprite.dataset.motion,motion);assert.equal(actor.children.at(-1).text,'Hero');}const defeated=make('hero',id,'hero','Hero','defeat','none','defeat',true);assert.equal(defeated.children[0].src,`/art/hero-${id}-guard.png`);assert.equal(defeated.children[0].dataset.keyframes,'false');}
 assert.equal(make('hero','assassin','hero','Hero').children[0].cls,'assassin-pose');
 for(const name of ['premium-melee','premium-cast','premium-bow','premium-shield','premium-hit','premium-projectile'])assert.ok(css.includes('@keyframes '+name));
 assert.match(css,/\.battlefield\[data-beat\] \.battle-hero\.premium-battle-hero \{animation:none!important/);
 assert.ok(app.includes("premiumBasicFx[c.classId]??'melee'"));
});
test('Live HTTP serves all five new battle sprites with exact bytes and WebP content type',{timeout:30000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ashen-battle-art-'));let child;
 try{for(const part of ['src','public','migrations'])cpSync(new URL('../'+part,import.meta.url),join(dir,part),{recursive:true});
 const socket=createServer();socket.listen(0,'127.0.0.1');await once(socket,'listening');const port=socket.address().port;await new Promise(resolve=>socket.close(resolve));
 child=spawn(process.execPath,[join(dir,'src','server.mjs')],{env:{...process.env,ASHEN_LOCAL_PORT:String(port)},stdio:['ignore','pipe','pipe']});let output='';child.stdout.on('data',c=>output+=c);child.stderr.on('data',c=>output+=c);
 const origin=`http://127.0.0.1:${port}`;let ready=false;for(let i=0;i<100;i++){try{ready=(await fetch(origin+'/api/health')).ok;}catch{}if(ready||child.exitCode!==null)break;await delay(80);}assert.ok(ready,output);
 for(const id of ids){const r=await fetch(`${origin}/art/hero-${id}-battle.webp`);assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),'image/webp');assert.equal(digest(Buffer.from(await r.arrayBuffer())),digest(asset(id)));}
 }finally{if(child&&child.exitCode===null){const done=once(child,'exit');child.kill();await done;}rmSync(dir,{recursive:true,force:true});}
});
