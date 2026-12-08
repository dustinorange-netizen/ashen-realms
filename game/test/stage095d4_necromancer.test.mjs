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
const png=name=>read(`public/art/hero-necromancer-${name}.png`);
function chunks(b){const result=[];for(let i=8;i<b.length;){const len=b.readUInt32BE(i);result.push({name:b.toString('ascii',i+4,i+8),data:b.subarray(i+8,i+8+len)});i+=len+12;}return result;}
test('Aligned transparent APNG contains seven frames, one playback, distinct timing, and true per-frame pixel changes',()=>{
 const a=chunks(png('cast')),b=chunks(png('soul-drain'));
 for(const [x,count] of [[a,7],[b,7]]){const ihdr=x.find(c=>c.name==='IHDR').data;assert.equal(ihdr.readUInt32BE(0),480);assert.equal(ihdr.readUInt32BE(4),480);assert.equal(ihdr[9],6);const ac=x.find(c=>c.name==='acTL').data;assert.equal(ac.readUInt32BE(0),count);assert.equal(ac.readUInt32BE(4),1);assert.equal(x.filter(c=>c.name==='fcTL').length,count);assert.ok(new Set(x.filter(c=>c.name==='fdAT').map(c=>createHash('sha256').update(c.data.subarray(4)).digest('hex'))).size>=5);}
 const times=x=>x.filter(c=>c.name==='fcTL').map(c=>c.data.readUInt16BE(20)/c.data.readUInt16BE(22));assert.notDeepEqual(times(a),times(b));assert.ok(times(a).reduce((s,v)=>s+v,0)<1);assert.ok(times(b).reduce((s,v)=>s+v,0)<1);
});
test('Necromancer normal/special/combo/final strike select real pose files; repeat playback, idle and reduced motion safe',()=>{
 let reduced=false;const image=(src,alt,cls,fallback)=>({src,alt,cls,fallback,dataset:{}});
 const fn=runInNewContext(app.slice(app.indexOf('function makeNecromancerPose('),app.indexOf('function makeBattleActor('))+'\nmakeNecromancerPose',{image,window:{matchMedia:()=>({matches:reduced})}});
 const normal=fn('Hero','attack','basic','active',true);assert.match(normal.src,/hero-necromancer-cast\.png\?play=1/);assert.equal(normal.dataset.keyframes,'true');assert.equal(normal.fallback,'/art/hero-necromancer-battle.webp');
 assert.match(fn('Hero','combo','soul','active',true).src,/soul-drain\.png\?play=2/);assert.match(fn('Hero','ability','soul','victory',true).src,/soul-drain\.png\?play=3/);assert.match(fn('Hero','attack','basic','victory',true).src,/cast\.png\?play=4/);
 assert.equal(fn('Hero','idle','none','active',false).src,'/art/hero-necromancer-guard.png');reduced=true;assert.equal(fn('Hero','attack','basic','active',true).src,'/art/hero-necromancer-guard.png');assert.match(css,/necromancer-pose\[data-keyframes="true"\].*animation:none!important/);
 assert.match(app,/else if\(kind==='hero'&&id==='necromancer'\)/);
});
test('Confirmed Necromancer techniques select separate one-shot animations for a hit, miss, and finishing blow',()=>{
 const image=(src,alt,cls,fallback)=>({src,alt,cls,fallback,dataset:{}});
 const section=(a,b)=>app.slice(app.indexOf(a),app.indexOf(b));
 const {deriveBattleBeat,makeNecromancerPose}=runInNewContext(
  section('const abilityFx =','const assassinPoseFiles')+
  section('function makeNecromancerPose(','function makePaladinPose(')+
  section('function damageFrom(','function addBattleAtmosphere(')+
  '\n;({deriveBattleBeat,makeNecromancerPose})',
  {image,window:{matchMedia:()=>({matches:false})}}
 );
 for(const [id,name,file] of [
  ['soul_drain','Soul Drain','soul-drain-full'],
  ['bone_spear','Bone Spear','bone-spear-full']
 ]){
  const asset=chunks(png(file));
  const meta=asset.find(c=>c.name==='acTL').data;
  assert.ok(meta.readUInt32BE(0)>=4);
  assert.equal(meta.readUInt32BE(4),1);
  for(const [status,lastEvents] of [
   ['active',[name+' deals 19 damage.','Ash Wolf hits you for 3 damage.']],
   ['active',[name+' misses.']],
   ['victory',[name+' deals 19 damage.']]
  ]){
   const beat=deriveBattleBeat({status,lastEvents,enemy:{name:'Ash Wolf'}},{id,name},true);
   assert.equal(beat.effectId,id);
   const pose=makeNecromancerPose('Hero',beat.heroMotion,beat.abilityId,status,true,beat.effectId);
   assert.ok(pose.src.startsWith('/art/hero-necromancer-'+file+'.png?play='));
   assert.equal(pose.alt,'Hero '+name);
   assert.match(pose.fallback,/hero-necromancer-soul-drain\.png\?play=/);
  }
 }
 assert.notDeepEqual(png('soul-drain-full'),png('bone-spear-full'));
});
test('Live HTTP serves exact Necromancer guard and animated PNG bytes including playback query',{timeout:30000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ashen-necromancer-'));let child;
 try{for(const part of ['src','public','migrations'])cpSync(new URL('../'+part,import.meta.url),join(dir,part),{recursive:true});const socket=createServer();socket.listen(0,'127.0.0.1');await once(socket,'listening');const port=socket.address().port;await new Promise(r=>socket.close(r));child=spawn(process.execPath,[join(dir,'src','server.mjs')],{env:{...process.env,ASHEN_LOCAL_PORT:String(port)},stdio:['ignore','pipe','pipe']});let output='';child.stdout.on('data',c=>output+=c);child.stderr.on('data',c=>output+=c);const origin=`http://127.0.0.1:${port}`;let ready=false;for(let i=0;i<100;i++){try{ready=(await fetch(origin+'/api/health')).ok;}catch{}if(ready||child.exitCode!==null)break;await delay(80);}assert.ok(ready,output);
 for(const name of ['guard','cast','soul-drain','soul-drain-full','bone-spear-full']){const r=await fetch(`${origin}/art/hero-necromancer-${name}.png?play=1`);assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),'image/png');assert.deepEqual(Buffer.from(await r.arrayBuffer()),png(name));}
 }finally{if(child&&child.exitCode===null){const done=once(child,'exit');child.kill();await done;}rmSync(dir,{recursive:true,force:true});}
});
