import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,cpSync,mkdtempSync,rmSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createHash} from 'node:crypto';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {gemTypes} from '../src/gems.mjs';
import {vaultTiers} from '../src/vault.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const app=read('public/app.js').toString();
const paths=['/art/area-gemstone-vault-premium.webp',...gemTypes.map(g=>`/art/gem-${g.id}.webp`),...vaultTiers.map(t=>`/art/card-${t.id}-portrait.webp`)];
const node=(tag,text,cls)=>({tag,text,cls,children:[],attrs:{},append(...x){this.children.push(...x)},replaceChildren(...x){this.children=x},setAttribute(k,v){this.attrs[k]=v}});
const image=(src,alt,cls)=>({tag:'img',src,alt,cls,children:[]});
const routes=()=>runInNewContext(app.slice(app.indexOf('const gemArtFiles='),app.indexOf('function renderCampHub('))+'\n'+app.slice(app.indexOf('function renderGemstoneVault('),app.indexOf('function renderCampTab('))+'\n({gemArt,gemLabel,vaultPortrait,renderGemFusion,renderGemstoneVault})',{node,image,makeButton:(label,handler,cls)=>Object.assign(node('button',label,cls),{handler})});
const descendants=x=>[x,...(x.children??[]).flatMap(descendants)];
test('Vault artwork resolves stable catalog IDs and all ten local images are distinct valid WebP files',()=>{
 const r=routes(),hashes=new Set();for(const g of gemTypes){const i=r.gemArt(g.id);assert.equal(i.src,`/art/gem-${g.id}.webp`);assert.equal(i.alt,'');}
 for(const t of vaultTiers){const i=r.vaultPortrait(t);assert.equal(i.src,`/art/card-${t.id}-portrait.webp`);assert.equal(i.alt,t.name+' portrait');}
 assert.equal(r.gemArt('unknown'),null);assert.equal(r.vaultPortrait({id:'unknown'}),null);
 for(const p of paths){const bytes=read('public'+p);assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',8,12),'WEBP');hashes.add(createHash('sha256').update(bytes).digest('hex'));assert.ok(read('src/server.mjs').toString().includes(p));}assert.equal(hashes.size,10);
 const css=read('public/style.css').toString();assert.match(css,/\.battlefield\[data-area-id="gemstone_vault"\][^{]*\{[^}]*area-gemstone-vault-premium\.webp/);assert.match(css,/\.battlefield\[data-area-id="class_advancement"\][^{]*\{[^}]*area-ascension-cave-premium\.webp/);
});
test('Vault renderer and Blacksmith show actual gem icons, readable ranks, enemy portraits and unchanged reward lock',()=>{
 const r=routes(),gems=gemTypes.map((g,i)=>({gemId:g.id,name:g.name,stars:i%5+1,quantity:3}));const tiers=vaultTiers.map(t=>({...t,available:false}));
 const data={character:{id:'hero',stats:{health:100}},vault:{claimed:true,eligible:true,resetAt:'2026-12-08T00:00:00Z',clear:{gems},tiers},equipment:{gems:{rewardSourceAvailable:true,maxStars:5,types:gemTypes.map(g=>({...g,bonusesByRank:[2,4,6,8,10]})),items:gems.map(g=>({...g,canFuse:g.stars<5}))}}};
 const v=descendants(r.renderGemstoneVault({},data));const imgs=v.filter(x=>x.tag==='img').map(x=>x.src);assert.equal(imgs.length,10);for(const p of paths)assert.ok(imgs.includes(p));assert.ok(v.filter(x=>x.tag==='button'&&x.text!=='Refresh daily status').every(x=>x.disabled&&x.text==='Daily limit reached'));
 const f=descendants(r.renderGemFusion({},data));assert.equal(f.filter(x=>x.tag==='img').length,10);assert.ok(f.some(x=>x.text?.includes('Maximum rank')));assert.ok(f.some(x=>x.text?.includes('Ember Ruby · 1★')));
 assert.ok(app.includes('gemLabel(compatibleGemId,socketText'));assert.ok(app.includes('gemLabel(item.socket.gemId'));assert.ok(app.includes('gemLabel(g.gemId,`Vault reward:'));
});
test('Live HTTP serves every new Vault illustration with correct MIME and exact bytes',{timeout:30000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ashen-vault-art-'));let child;try{
 for(const part of ['src','public','migrations'])cpSync(new URL('../'+part,import.meta.url),join(dir,part),{recursive:true});const listener=createServer();listener.listen(0,'127.0.0.1');await once(listener,'listening');const port=listener.address().port;await new Promise(resolve=>listener.close(resolve));child=spawn(process.execPath,[join(dir,'src','server.mjs')],{env:{...process.env,ASHEN_LOCAL_PORT:String(port)},stdio:['ignore','pipe','pipe']});let output='';child.stdout.on('data',c=>output+=c);child.stderr.on('data',c=>output+=c);
 const origin=`http://127.0.0.1:${port}`;let ready=false;for(let i=0;i<100;i++){try{ready=(await fetch(origin+'/api/health')).ok;}catch{}if(ready||child.exitCode!==null)break;await delay(80);}assert.ok(ready,output);
 for(const p of [...paths,...vaultTiers.map(t=>`/art/mob-${t.id}-premium.webp`)]){const res=await fetch(origin+p);assert.equal(res.status,200);assert.equal(res.headers.get('content-type'),'image/webp');assert.deepEqual(Buffer.from(await res.arrayBuffer()),read('public'+p));}
 assert.match(await(await fetch(origin+'/')).text(),/0\.9\.5-map\.62/);
 }finally{if(child&&child.exitCode===null){const done=once(child,'exit');child.kill();await done;}rmSync(dir,{recursive:true,force:true});}
});

test('All three Vault battle actors use distinct dedicated transparent WebP sprites',()=>{
 const hashes=new Set();for(const t of vaultTiers){const name=`mob-${t.id}-premium.webp`,bytes=read('public/art/'+name);assert.ok(app.includes(`${t.id}:'${name}'`));assert.equal(bytes.toString('ascii',12,16),'VP8X');assert.ok(bytes[20]&16,'WebP alpha flag');hashes.add(createHash('sha256').update(bytes).digest('hex'));assert.ok(read('src/server.mjs').toString().includes('/art/'+name));}assert.equal(hashes.size,3);
});
