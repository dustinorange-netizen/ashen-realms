import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const app=readFileSync(new URL('../public/app.js',import.meta.url),'utf8'),css=readFileSync(new URL('../public/style.css',import.meta.url),'utf8');
const helpers=app.slice(app.indexOf('// Stage 09.5d.5 — per-hero'),app.indexOf('function equipmentBonusText('));
const journal=app.slice(app.indexOf('function titleBonusText('),app.indexOf('function renderAdventureTabs('));
function el(tag,text,cls){return {tag,text,cls,children:[],dataset:{},attrs:{},listeners:{},value:'',classList:{toggle(){}},append(...x){this.children.push(...x)},replaceChildren(...x){this.children=x},addEventListener(k,v){this.listeners[k]=v},setAttribute(k,v){this.attrs[k]=v},removeAttribute(k){delete this.attrs[k]},get textContent(){return this.text??''},set textContent(v){this.text=v},get options(){return this.children.flatMap(c=>c.children??[])}};}
function model(storage=new Map()){const context={localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},node:el,makeButton:(text,handler,cls)=>({...el('button',text,cls),handler}),meter:()=>el('meter'),celebrationSoundEnabled:()=>true,milestoneTitle:e=>e.id,showMilestone(){},romanRank:n=>String(n)};return runInNewContext(helpers+journal+'\n;({observeNewNotices,noticePending,noticeDot,markNoticeViewed,renderJournal,renderJournalSection})',context);}
const hero=id=>({character:{id},equipment:{inventory:[{instanceId:'old'}]},journal:{day:'2026-12-05',quests:[{id:'q',name:'Quest',description:'Win',progress:0,target:1,gold:35,claimed:false}],achievements:[{id:'old',title:'Old',name:'Old',unlocked:true,bonuses:{}}]},milestones:[]});
const flatten=e=>[e,...e.children.flatMap(flatten)];
test('Discovery indicators are per-hero, persistent after reload, acknowledge only selected item, and reflect current claimable rewards',()=>{
 const storage=new Map(),api=model(storage),a=hero('a'),b=hero('b');api.observeNewNotices(a);api.observeNewNotices(b);assert.equal(api.noticePending(a,'adventure'),false);
 a.equipment.inventory.push({instanceId:'new1'},{instanceId:'new2'});a.journal.achievements.push({id:'new',unlocked:true,title:'New',name:'New',bonuses:{}});a.milestones.push({id:'m',at:'2026-12-05'});a.journal.quests[0].progress=1;
 for(const key of ['gear','camp','titles','history','quests','journal','adventure','gear:new1','title:new','milestone:m'])assert.equal(api.noticePending(a,key),true,key);assert.equal(api.noticePending(b,'adventure'),false);
 const dot=api.noticeDot(el('button'),a,'camp');assert.equal(dot.dataset.newUnread,'true');api.markNoticeViewed({querySelectorAll:()=>[dot]},a,'gear:new1');assert.equal(api.noticePending(a,'gear:new1'),false);assert.equal(dot.dataset.newUnread,'true');
 const reloaded=model(storage);reloaded.observeNewNotices(a);assert.equal(reloaded.noticePending(a,'gear:new1'),false);assert.equal(reloaded.noticePending(a,'gear:new2'),true);reloaded.markNoticeViewed({querySelectorAll:()=>[dot]},a,'gear:new2');assert.equal(dot.dataset.newUnread,'false');
 reloaded.markNoticeViewed({},a,'title:new');reloaded.markNoticeViewed({},a,'milestone:m');assert.equal(reloaded.noticePending(a,'journal'),true);a.journal.quests[0].claimed=true;assert.equal(reloaded.noticePending(a,'adventure'),false);assert.equal(reloaded.noticePending(b,'adventure'),false);
});
test('Journal navigation renders one section at a time and routes new-title, quest and history notifications',()=>{
 const api=model(),d=hero('hero');api.observeNewNotices(d);d.journal.achievements.push({id:'new',title:'New title',name:'New achievement',description:'Win',unlocked:true,bonuses:{weaponPower:1}});d.journal.quests[0].progress=1;d.milestones.push({id:'m',at:'2026-12-05'});
 const root=api.renderJournal({},d),nav=root.children[1],body=root.children[2];assert.equal(nav.children.length,3);assert.ok(nav.children.every(b=>b.dataset.newUnread==='true'));
 const find=cls=>flatten(body).find(e=>e.cls===cls);assert.ok(find('title-collection'));assert.equal(find('journal-entry'),undefined);const picker=flatten(body).find(e=>e.tag==='select');assert.equal(picker.value,'new');assert.ok(picker.options.some(x=>x.text.includes('NEW')));
 flatten(body).find(e=>e.text==='Mark new title viewed').handler();assert.equal(api.noticePending(d,'titles'),false);nav.children[0].handler();assert.ok(find('journal-entry'));assert.equal(find('title-collection'),undefined);assert.equal(flatten(body).find(e=>e.text==='Claim 35 Gold').dataset.newUnread,'true');nav.children[2].handler();assert.ok(find('milestone-history'));assert.equal(find('title-collection'),undefined);flatten(body).find(e=>e.text==='m').handler();assert.equal(api.noticePending(d,'history'),false);
});
test('Wider camp retains original height ratio and map-marker positioning; notification scopes exist on real menu and item renderers',()=>{
 assert.match(css,/\.camp-visual-map,\.camp-map-links,\.camp-potion-shortcut\{width:min\(100%,1036\.8px,103\.68vh\)/);assert.match(css,/\.camp-visual-map\{aspect-ratio:2\.16/);assert.ok(Math.abs(1036.8/2.16-864/1.8)<1e-9);assert.match(css,/\.camp-map-marker\{top:clamp\(24px,calc\(60% \+ \(var\(--marker-y\) - 60%\) \* 1\.44\),calc\(100% - 24px\)\)/);assert.match(css,/\.camp-map-marker\[data-new-scope\]\{position:absolute/);
 for(const phrase of ["noticeDot(manage,data,'gear')","noticeDot(tile,data,`gear:${key}`)","noticeDot(b,data,'gear')","noticeDot(b,data,tab.id)","noticeDot(adventureButton,data,'adventure')"])assert.ok(app.includes(phrase),phrase);
});
