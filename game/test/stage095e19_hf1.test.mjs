import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const src=read('public/app.js');
function el(tag,text,cls){return {tag,text,cls,children:[],attrs:{},disabled:false,append(...x){this.children.push(...x)},setAttribute(k,v){this.attrs[k]=v},remove(){this.parent.children=this.parent.children.filter(x=>x!==this)}}}
test('Bundled honor markup exactly matches all canonical SVG files and scopes every paint server per emblem',()=>{
 const code=src.slice(src.indexOf('const honorEmblemSource='),src.indexOf('// Stage 09.5e.7'))+'\n;({honorEmblemSource,honorEmblem})';
 const {honorEmblemSource,honorEmblem}=runInNewContext(code,{node:el});
 const files=readdirSync(new URL('../public/art/',import.meta.url)).filter(x=>x.startsWith('honor-'));assert.equal(files.length,13);
 for(const file of files){const id=file.slice(6,-4);assert.equal(honorEmblemSource[id],read('public/art/'+file).trim());const a=honorEmblem(id),b=honorEmblem(id);assert.notEqual(a.innerHTML,b.innerHTML);assert.match(a.innerHTML,/id="honor-\d+-metal"/);for(const [,ref] of a.innerHTML.matchAll(/url\(#([^)]*)\)/g))assert.ok(a.innerHTML.includes(`id="${ref}"`));assert.equal(a.cls,'honor-emblem');}
});
test('A failed refresh pauses stale actions and replaces the old error rather than appending repeated messages',async()=>{
 const controls=[el('button'),el('select')];const panel={dataset:{characterId:'h'},children:[el('section')],isConnected:true,closest(){return this},querySelectorAll(){return controls},querySelector(s){return this.children.find(x=>x.cls?.includes(s.slice(1)))},prepend(x){x.parent=this;this.children.unshift(x)}};
 let requests=0;let canceled=0;const context={node:el,makeButton:(t,h,c)=>({...el('button',t,c),handler:h}),cancelCombatRecovery:()=>canceled++,console:{error(){}},fetch:async()=>{requests++;return {status:503,ok:false}},AbortSignal,activeCharacterId:'h'};
 const load=runInNewContext(src.slice(src.indexOf('function showCombatRefreshError('),src.indexOf('// The map, selected area board'))+'\nloadCombatPanel',context);
 assert.equal(await load(panel),false);assert.equal(await load(panel),false);assert.equal(canceled,2);assert.equal(requests,2);assert.equal(panel.children.length,2);assert.equal(panel.dataset.refreshFailed,'true');assert.ok(controls.every(c=>c.disabled));assert.match(panel.children[0].children[2].text,/503/);assert.equal(panel.children[0].children[3].text,'Retry server refresh');
 for(const name of ['postCombat','postEquipment']){const start=src.indexOf('async function '+name+'('),end=src.indexOf('\n}',start)+2;const action=runInNewContext(src.slice(start,end)+'\n'+name,{fetch:()=>{throw Error('must not mutate stale state')}});await action('/api/blocked',{characterId:'h'},panel);}
});
