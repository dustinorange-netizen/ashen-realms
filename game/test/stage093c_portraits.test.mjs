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
const ids=['warrior','mage','ranger','assassin','necromancer','paladin'];
const digest=b=>createHash('sha256').update(b).digest('hex');
const asset=id=>readFileSync(new URL(`../public/art/hero-${id}-portrait.webp`,import.meta.url));
const assassinHash='ab7e9e1497305005fef6442f5d4585d42222c7627579d40381e56adf8dd5ca91';
test('All six classes have distinct local WebP portraits, original Assassin is unchanged, SVGs retained',()=>{
 const hashes=new Set();for(const id of ids){const b=asset(id);assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');assert.ok(b.length>30000);hashes.add(digest(b));assert.ok(server.includes(`'/art/hero-${id}-portrait.webp': asset('art/hero-${id}-portrait.webp','image/webp')`));assert.match(read(`public/art/hero-${id}.svg`),/<svg[\s>]/);}
 assert.equal(hashes.size,6);assert.equal(digest(asset('assassin')),assassinHash);assert.ok(app.includes("image(profileArtPath(c.classId),`${c.className} portrait`,'hero-portrait',artPath('hero',c.classId))"));
});
function element(tag,text='',cls=''){return {tag,text,cls,children:[],dataset:{},attrs:{},append(...children){this.children.push(...children);},replaceChildren(...children){this.children=children;},setAttribute(k,v){this.attrs[k]=v;},querySelectorAll(){return this.children.filter(c=>c.dataset.classChoice);}};}
test('Class gallery selects real native select value; dropdown selection updates preview and pressed state for all six paths',()=>{
 const classes=ids.map((id,i)=>({id,name:id,description:`Path ${id}`,strength:i+3,dexterity:4,intelligence:5,vitality:6}));
 const gallery=element('div'),preview=element('div'),classSelect={value:'warrior'};
 const context={classOptions:classes,classSelect,$:id=>id==='class-gallery'?gallery:preview,node:element,makeButton:(label,handler,cls)=>Object.assign(element('button',label,cls),{click:handler}),image:(src,alt,cls,fallback)=>Object.assign(element('img',alt,cls),{src,fallback}),artPath:(_,id)=>`/art/hero-${id}.svg`};
 const code=app.slice(app.indexOf('const classPortraitFiles='),app.indexOf('const image='))+app.slice(app.indexOf('function renderClassGallery('),app.indexOf('function meter('))+'\n;({renderClassGallery,renderPreview})';
 const renderer=runInNewContext(code,context);renderer.renderClassGallery();renderer.renderPreview();assert.equal(gallery.children.length,6);
 for(const [i,id] of ids.entries()){const tile=gallery.children[i];tile.click();assert.equal(classSelect.value,id);assert.equal(tile.attrs['aria-pressed'],'true');assert.equal(gallery.children.filter(b=>b.attrs['aria-pressed']==='true').length,1);assert.equal(preview.children[0].src,`/art/hero-${id}-portrait.webp`);assert.equal(preview.children[0].fallback,`/art/hero-${id}.svg`);assert.equal(preview.children[1].children[1].text,id);assert.equal(preview.children[1].children[3].children[0].children[1].text,String(i+3));}
 classSelect.value='mage';renderer.renderPreview();assert.equal(gallery.children[1].attrs['aria-pressed'],'true');assert.equal(preview.children[0].src,'/art/hero-mage-portrait.webp');
 assert.match(app,/classSelect\.addEventListener\('change',renderPreview\)/);assert.match(app,/classId:classSelect\.value/);assert.match(read('public/index.html'),/id="class-gallery"/);assert.match(css,/grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
});
test('Actual HTTP server serves exact bytes of all six portraits with WebP content type',{timeout:30000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ashen-portraits-'));let child;
 try{for(const part of ['src','public','migrations'])cpSync(new URL('../'+part,import.meta.url),join(dir,part),{recursive:true});
 const socket=createServer();socket.listen(0,'127.0.0.1');await once(socket,'listening');const port=socket.address().port;await new Promise(resolve=>socket.close(resolve));
 child=spawn(process.execPath,[join(dir,'src','server.mjs')],{env:{...process.env,ASHEN_LOCAL_PORT:String(port)},stdio:['ignore','pipe','pipe']});let output='';child.stdout.on('data',c=>output+=c);child.stderr.on('data',c=>output+=c);
 const origin=`http://127.0.0.1:${port}`;let ready=false;for(let i=0;i<100;i++){try{ready=(await fetch(origin+'/api/health')).ok;}catch{}if(ready||child.exitCode!==null)break;await delay(80);}assert.ok(ready,output);
 for(const id of ids){const r=await fetch(`${origin}/art/hero-${id}-portrait.webp`);assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),'image/webp');assert.equal(digest(Buffer.from(await r.arrayBuffer())),digest(asset(id)));}
 const page=await fetch(origin+'/');assert.equal(page.status,200);assert.match(await page.text(),/id="class-gallery"/);
 }finally{if(child&&child.exitCode===null){const done=once(child,'exit');child.kill();await done;}rmSync(dir,{recursive:true,force:true});}
});
