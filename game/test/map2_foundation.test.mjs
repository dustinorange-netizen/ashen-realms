import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {frontierAreas,frontierRoute,frontierSnapshot} from '../src/frontier.mjs';
import {openDatabase} from '../src/db.mjs';
test('Second map separates two territories before the optional advancement milestone; Demon Trials followed by the future passage',()=>{
 assert.equal(frontierRoute.length,9);
 assert.deepEqual(frontierRoute.filter(x=>x.kind==='territory').map(x=>x.chapter),[1,1,1,2,2,2]);
 assert.equal(frontierRoute[2].id,'class_advancement');assert.equal(frontierRoute[2].minLevel,50);
 assert.deepEqual(frontierRoute[2].requires,['glacial_basin']);
 assert.equal(frontierRoute[2].optional,true);assert.deepEqual(frontierRoute[4].requires,['winter_citadel']);assert.deepEqual(frontierRoute[2].advancementRequires,['class_change_quest','class_change_boss_victory','class_change_item']);
 assert.equal(frontierRoute.find(n=>n.id==='demon_trials').id,'demon_trials');assert.equal(frontierRoute.find(n=>n.id==='demon_trials').rewardPurpose,'equipment_star_ascension');
 assert.deepEqual(frontierRoute.filter(n=>n.live).map(n=>n.id),frontierAreas.map(a=>a.id));
 assert.equal(new Set(frontierRoute.map(x=>x.id)).size,9);
});
test('Sequential gates preserved; level 50 alone never unlocks a planned feature',()=>{
 const db=openDatabase(':memory:');try{
 db.exec("INSERT INTO accounts(id) VALUES('map-account'); INSERT INTO characters(id,account_id,name,class_id,level) VALUES('map-hero','map-account','Map Hero','assassin',1)");
 const snapshot=(complete)=>frontierSnapshot(db,'map-hero',complete,null);
 let f=snapshot(false);assert.equal(f.route[0].status,'locked');assert.equal(f.route[0].playable,false);
 f=snapshot(true);assert.equal(f.route[0].status,'available');assert.equal(f.route[0].playable,true);assert.equal(f.route[2].levelMet,false);assert.equal(f.eligible,true);assert.equal(f.areas[0].enemies[0].status,'available');assert.ok(f.areas.every(a=>!('minLevel' in a)&&a.enemies.every(e=>!('minLevel' in e))));
 db.exec("UPDATE characters SET level=50 WHERE id='map-hero'");f=snapshot(true);assert.equal(f.route[2].levelMet,true);
 assert.equal(f.route[1].status,'locked');assert.equal(f.route[1].playable,false);
 assert.equal(f.route[3].status,'locked');assert.equal(f.route[4].status,'locked');assert.equal(f.route[5].status,'locked');assert.equal(f.route[6].status,'locked');assert.equal(f.route[6].playable,false);assert.equal(f.route[2].playable,false);assert.equal(f.route[2].status,'planned');assert.equal(f.route[7].playable,false);assert.equal(f.route[7].status,'locked');
 assert.equal(f.areas.length,7);assert.equal(f.areas[0].enemies.length,5);assert.equal(f.total,6);
 assert.equal(db.prepare('SELECT max(version) v FROM schema_migrations').get().v,46);
 }finally{db.close();}
});
test('Illustrated map renders nine landmarks with live travel and nonplayable previews',()=>{
 const app=readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 class E{constructor(tag,text='',cls=''){Object.assign(this,{tag,text:text??'',cls,children:[],attrs:{}});}append(...children){this.children.push(...children);}setAttribute(k,v){this.attrs[k]=v;}get textContent(){return [this.text,...this.children.map(x=>x.textContent)].join(' ');}all(f){return [...(f(this)?[this]:[]),...this.children.flatMap(x=>x.all(f))];}}
 const node=(...args)=>new E(...args),ctx={node,image:()=>node('img'),makeButton:(t,click,cls)=>Object.assign(node('button',t,cls),{click}),worldMapModes:new Map(),selectedAreas:new Map(),loadCombatPanel:()=>{},revealMapDestination:(panel,selector)=>{ctx.revealed=selector;},mapStatusLabels:{locked:'Locked',available:'Available',cleared:'Cleared'}};
 const render=runInNewContext(app.slice(app.indexOf('function renderFrontier('),app.indexOf('function renderWorldMap('))+'\nrenderFrontier',ctx);
 const db=openDatabase(':memory:');try{db.exec("INSERT INTO accounts(id) VALUES('a'); INSERT INTO characters(id,account_id,name,class_id,level) VALUES('hero','a','Hero','assassin',50)");const f=frontierSnapshot(db,'hero',true,null),el=render(null,{character:{id:'hero'},expanded:{beyond:f}});
 const data={character:{id:'hero',stats:{health:100}},expanded:{beyond:f}};
 const markers=e=>e.all(x=>x.attrs['data-frontier-id']);const click=(e,id)=>markers(e).find(x=>x.attrs['data-frontier-id']===id).click();
 assert.equal(markers(el).length,9);assert.equal(el.all(e=>e.cls==='frontier-area-card').length,0);assert.equal(el.all(e=>e.cls==='frontier-selected-detail').length,1);
 click(el,'frostveil_pass');assert.equal(ctx.worldMapModes.get('hero'),'area');assert.equal(ctx.selectedAreas.get('hero'),'frostveil_pass');
 click(el,'glacial_basin');assert.equal(ctx.worldMapModes.get('hero'),'beyond');assert.equal(render(null,data).all(e=>e.tag==='button').at(-1).disabled,true);
 click(el,'class_advancement');assert.equal(ctx.worldMapModes.get('hero'),'beyond');assert.equal(ctx.revealed,'.frontier-selected-detail');let cave=render(null,data);assert.match(cave.textContent,/Level 50 · Class-change quest · Boss victory · Class-change item/);assert.match(cave.textContent,/Clear Shattered Glacier to discover the cave/);assert.match(cave.textContent,/Never required for the main route or Demon Trials/);
 click(el,'demon_trials');assert.equal(ctx.worldMapModes.get('hero'),'beyond');assert.match(render(null,data).textContent,/Gold alone cannot unlock stars/);
 f.areas[0].status='cleared';f.areas[0].completed=5;f.areas[1].status='available';f.route[0].status='cleared';f.route[1].status='available';ctx.selectedAreas.clear();let next=render(null,data);assert.match(next.all(e=>e.cls==='frontier-selected-detail')[0].textContent,/Shattered Glacier/);click(next,'glacial_basin');assert.equal(ctx.worldMapModes.get('hero'),'area');assert.equal(ctx.selectedAreas.get('hero'),'glacial_basin');

 }finally{db.close();}
});
