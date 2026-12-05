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
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const app=read('public/app.js').toString(),css=read('public/style.css').toString();
const png=name=>read(`public/art/hero-assassin-premium-${name}.png`);
function chunks(b){const result=[];for(let i=8;i<b.length;){const len=b.readUInt32BE(i);result.push({name:b.toString('ascii',i+4,i+8),data:b.subarray(i+8,i+8+len)});i+=len+12;}return result;}
test('Aligned transparent APNG contains six or seven frames, one playback, distinct timing, and true per-frame pixel changes',()=>{
 const a=chunks(png('slash')),b=chunks(png('shadow'));
 for(const [x,count] of [[a,6],[b,7]]){const ihdr=x.find(c=>c.name==='IHDR').data;assert.equal(ihdr.readUInt32BE(0),480);assert.equal(ihdr.readUInt32BE(4),480);assert.equal(ihdr[9],6);const ac=x.find(c=>c.name==='acTL').data;assert.equal(ac.readUInt32BE(0),count);assert.equal(ac.readUInt32BE(4),1);assert.equal(x.filter(c=>c.name==='fcTL').length,count);assert.ok(new Set(x.filter(c=>c.name==='fdAT').map(c=>createHash('sha256').update(c.data.subarray(4)).digest('hex'))).size>=5);}
 const times=x=>x.filter(c=>c.name==='fcTL').map(c=>c.data.readUInt16BE(20)/c.data.readUInt16BE(22));assert.notDeepEqual(times(a),times(b));assert.ok(times(a).reduce((s,v)=>s+v,0)<1);assert.ok(times(b).reduce((s,v)=>s+v,0)<1);
});
test('Assassin normal, special, combo, final strike, reduced motion and legacy non-attack routes',()=>{
 let reduced=false;const image=(src,alt,cls,fallback)=>({src,alt,cls,fallback,dataset:{},setAttribute(){}});
 const fn=runInNewContext(app.slice(app.indexOf('const assassinPoseFiles'),app.indexOf('// Warrior animation:'))+'\nmakeAssassinPose',{image,window:{matchMedia:()=>({matches:reduced})}});
 const normal=fn('Hero','attack','basic','active',true);assert.match(normal.src,/premium-slash\.png\?play=1/);assert.equal(normal.dataset.keyframes,'true');assert.equal(normal.fallback,'/art/hero-assassin-attack.png');
 assert.match(fn('Hero','combo','shadow','active',true).src,/premium-shadow\.png\?play=2/);assert.match(fn('Hero','ability','shadow','victory',true).src,/premium-shadow\.png\?play=3/);assert.match(fn('Hero','attack','basic','victory',true).src,/premium-slash\.png\?play=4/);assert.equal(fn('Hero','combo','basic','active',true).fallback,'/art/hero-assassin-combo.png');
 assert.equal(fn('Hero','idle','none','active',false).src,'/art/hero-assassin-premium-guard.png');assert.equal(fn('Hero','victory','none','victory',false).src,'/art/hero-assassin-premium-guard.png');assert.equal(fn('Hero','defeat','none','defeat',true).src,'/art/hero-assassin-defeat-sequence.png');assert.equal(fn('Hero','hurt','none','active',true).src,'/art/hero-assassin-hurt.png');assert.equal(fn('Hero','flee','none','fled',true).src,'/art/hero-assassin-run.png');
 reduced=true;assert.equal(fn('Hero','ability','shadow','active',true).src,'/art/hero-assassin-premium-guard.png');assert.match(css,/assassin-pose\[data-keyframes="true"\].*animation:none!important/);
});
test('Live HTTP serves exact Assassin guard and animated PNG bytes including playback query',{timeout:30000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ashen-assassin-upgrade-'));let child;
 try{for(const part of ['src','public','migrations'])cpSync(new URL('../'+part,import.meta.url),join(dir,part),{recursive:true});const socket=createServer();socket.listen(0,'127.0.0.1');await once(socket,'listening');const port=socket.address().port;await new Promise(r=>socket.close(r));child=spawn(process.execPath,[join(dir,'src','server.mjs')],{env:{...process.env,ASHEN_LOCAL_PORT:String(port)},stdio:['ignore','pipe','pipe']});let output='';child.stdout.on('data',c=>output+=c);child.stderr.on('data',c=>output+=c);const origin=`http://127.0.0.1:${port}`;let ready=false;for(let i=0;i<100;i++){try{ready=(await fetch(origin+'/api/health')).ok;}catch{}if(ready||child.exitCode!==null)break;await delay(80);}assert.ok(ready,output);
 for(const name of ['guard','slash','shadow']){const r=await fetch(`${origin}/art/hero-assassin-premium-${name}.png?play=1`);assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),'image/png');assert.deepEqual(Buffer.from(await r.arrayBuffer()),png(name));}
 }finally{if(child&&child.exitCode===null){const done=once(child,'exit');child.kill();await done;}rmSync(dir,{recursive:true,force:true});}
});
