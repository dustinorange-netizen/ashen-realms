import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {towerFloors,towerChapters,towerFloorRewards} from '../src/tower.mjs';
import {expandedAreas} from '../src/expanded-areas.mjs';
import {frontierAreas,frontierRewards} from '../src/frontier.mjs';
import {huntContracts} from '../src/hunts.mjs';
import {routeNodes} from '../src/route.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const app=read('public/app.js'),css=read('public/style.css');
class E {constructor(tag,text='',cls=''){Object.assign(this,{tag,text:text??'',cls,children:[],attrs:{},disabled:false});}append(...children){this.children.push(...children);}setAttribute(k,v){this.attrs[k]=v;}addEventListener(k,fn){(this.events??={})[k]=fn;}get lastChild(){return this.children.at(-1);}get textContent(){return [this.text,...this.children.map(x=>x.textContent)].join(' ');}all(f){return [...(f(this)?[this]:[]),...this.children.flatMap(c=>c.all(f))];}}
const node=(...x)=>new E(...x),image=(src,alt,cls,fallback)=>{const e=node('img','',cls);e.attrs={src,alt,fallback};return e;};
const calls=[],ctx={node,image,makeButton:(text,handler,cls)=>{const b=node('button',text,cls);b.click=handler;return b;},enemyCardArtPath:id=>`/art/${id}.webp`,battleEnemyFallbacks:{},towerPageStates:new Map(),worldMapModes:new Map(),selectedAreas:new Map(),mapStatusLabels:{available:'Available',locked:'Locked',cleared:'Cleared'},loadCombatPanel:()=>{},requestId:()=> 'req',postCombat:(...args)=>calls.push(args),towerRewardPreview:(reward,earned)=>node('div',`${reward.name} ${earned?'Reward earned':'First-clear reward'}`),rewardFromTower:()=>null};
const render=runInNewContext(app.slice(app.indexOf('const collectorTowerCards='),app.indexOf('function renderCampServices('))+'\n'+app.slice(app.indexOf('function renderRepeatableHunts('),app.indexOf('function potionArt('))+'\n({renderTowerBoard,renderExpandedAreaBoard,renderRoute,renderRepeatableHunts,renderFrontier})',ctx);
const hero={id:'hero',level:31,xp:500,stats:{health:100}};
const cards=b=>b.all(e=>e.cls.split(' ').includes('monster-card'));
const portrait=c=>c.all(e=>e.cls.split(' ').includes('monster-portrait'))[0];
const tower={eligible:true,highestCleared:21,total:25,nextFloor:22,note:'First-clear XP only',chapters:towerChapters.map(c=>({...c,total:c.last-c.first+1,completed:Math.max(0,Math.min(c.last,21)-c.first+1)})),floors:towerFloors.slice(0,25).map(f=>({...f,status:f.floor<=21?'cleared':f.floor===22?'available':'locked',reward:towerFloorRewards[f.floor]}))};
test('All 25 Tower portrait cards keep canonical names, levels, floor roles, reward states and request identities across ten-floor pages',()=>{
 for(let page=0;page<3;page++){
  ctx.towerPageStates.set(hero.id,{page,nextFloor:22});const list=cards(render.renderTowerBoard(null,{character:hero,tower}));const expected=tower.floors.slice(page*10,page*10+10);assert.equal(list.length,expected.length);
  for(let i=0;i<expected.length;i++){const f=expected[i],c=list[i],p=portrait(c);assert.equal(p.attrs['data-card-scene'],'trial-tower');assert.ok(p.cls.includes('monster-role-'+f.role));assert.equal(p.children[2].text,f.name);assert.match(p.children[0].text,new RegExp('FLOOR '+String(f.floor).padStart(2,'0')));assert.equal(p.children[1].attrs.src,`/art/${f.id}.webp`);assert.ok(c.textContent.includes(`Level ${f.level} · ${f.floor<=21?0:f.xp} XP · ${f.gold} Gold`));assert.equal(c.disabled,f.floor>22);if(f.reward)assert.ok(c.textContent.includes(f.reward.name));assert.ok(c.attrs['aria-label'].includes(f.name));if(!c.disabled){c.click();assert.equal(calls.at(-1)[1].towerFloor,f.floor);}}
 }
});
test('Campaign, Frostveil, intro and hunt cards use canonical names and correct encounter actions; placeholder and gates remain explicit',()=>{
 for(const area of [...expandedAreas,...frontierAreas]){const a={...area,status:'available',completed:0,enemies:area.enemies.map((m,i)=>({...m,status:i===0?'available':'locked',xpReward:m.xp,goldReward:m.gold,placeholderArt:m.artStatus==='placeholder',reward:frontierRewards[m.id]}))};const list=cards(render.renderExpandedAreaBoard(null,{character:hero,expanded:{enabled:true}},a));assert.equal(list.length,5);for(let i=0;i<5;i++){const c=list[i],m=a.enemies[i],p=portrait(c);assert.equal(p.attrs['data-card-scene'],a.id);assert.equal(p.children[2].text,m.name);assert.equal(c.disabled,i!==0);assert.ok(c.textContent.includes(`Enemy Lv ${m.level}`));if(m.placeholderArt)assert.match(c.textContent,/TEMPORARY ART/);}list[0].click();assert.equal(calls.at(-1)[1].areaId,a.id);assert.equal(calls.at(-1)[1].enemyId,a.enemies[0].id);}
 const enemies=routeNodes.map((n,i)=>({id:n.enemyId,name:n.enemyId,level:i+1}));const route={area:'Intro',completed:0,total:5,nodes:routeNodes.map((n,i)=>({...n,status:i===0?'available':'locked'}))};const intro=cards(render.renderRoute(null,{character:hero,route,enemies}));assert.equal(intro.length,5);intro[0].click();assert.equal(calls.at(-1)[1].routeNode,1);assert.equal(portrait(intro[0]).children[2].text,enemies[0].name);
 const hunts=huntContracts.map((h,i)=>({...h,name:h.enemy.name,level:h.enemy.level,regionName:h.areaId,xpReward:h.enemy.xp,goldReward:h.enemy.gold,status:i===0?'available':'locked'}));const list=cards(render.renderRepeatableHunts(null,{character:hero,hunts}));assert.equal(list.length,5);for(let i=0;i<5;i++){assert.equal(portrait(list[i]).children[2].text,hunts[i].name);assert.equal(list[i].disabled,i!==0);}list[0].click();assert.equal(calls.at(-1)[1].huntId,hunts[0].id);
});
test('Card presentation keeps locked text legible, supports keyboard focus, reduced motion and separates scene artwork from battle assets',()=>{assert.match(css,/\.monster-card\.route-locked:disabled,\.monster-card\.tower-floor-locked:disabled,\.monster-card\.hunt-locked:disabled \{opacity:1;filter:none/);assert.match(css,/\.monster-card:focus-visible/);assert.match(css,/prefers-reduced-motion:reduce\)\{\.monster-card/);assert.match(css,/\.monster-card \.monster-portrait\[data-card-scene="trial-tower"\]/);assert.match(css,/\.monster-card \.monster-portrait img[^}]*object-fit:contain!important/);});

test('Collector card art is restricted to all twenty-five canonical Tower identities and switches only after a successful image load',()=>{
 const paths=new Set();
 for(let page=0;page<3;page++){
  ctx.towerPageStates.set(hero.id,{page,nextFloor:22});
  const list=cards(render.renderTowerBoard(null,{character:hero,tower}));
  for(let i=0;i<list.length;i++){
   const f=tower.floors[page*10+i],p=portrait(list[i]);
   assert.equal(p.children[1].attrs.src,`/art/${f.id}.webp`,'fallback stays separate');
   assert.equal(p.children.length,4);const art=p.children[3];
   assert.equal(art.cls,'collector-card-art');assert.equal(art.attrs.src,`/art/card-${f.id}-collector.webp`);assert.equal(art.attrs['aria-hidden'],'true');assert.equal(art.attrs.alt,'');
   assert.ok(!p.attrs['data-collector-ready']);art.events.load();assert.equal(p.attrs['data-collector-ready'],'true');art.events.error();assert.equal(p.attrs['data-collector-ready'],'false');
   paths.add(art.attrs.src);assert.ok(list[i].textContent.includes(f.role.toUpperCase()));
  }
 }
 assert.equal(paths.size,25);
 assert.match(css,/\.monster-card \.monster-portrait\[data-collector-ready="true"\] \.collector-card-art \{visibility:visible/);
 assert.match(css,/\.collector-card-art \{[^}]*visibility:hidden/);
});


test('Intro collector art maps all five canonical route identities with original fallback and unchanged lock/action behavior',()=>{
 const names=['Ash Wolf','Mire Slime','Hollow Bandit','Thorn Stalker','Grave Warden'];
 const enemies=routeNodes.map((n,i)=>({id:n.enemyId,name:names[i],level:[1,1,2,2,3][i]}));
 const route={area:'The Forsaken Path',completed:1,total:5,nodes:routeNodes.map((n,i)=>({...n,status:i===0?'cleared':i===1?'available':'locked'}))};
 const list=cards(render.renderRoute(null,{character:hero,route,enemies}));
 assert.equal(list.length,5);
 for(let i=0;i<5;i++){const n=routeNodes[i],c=list[i],p=portrait(c),a=p.children[3];
  assert.equal(p.children[2].text,names[i]);assert.equal(p.children[1].attrs.src,`/art/${n.enemyId}.webp`);assert.equal(a.attrs.src,`/art/card-${n.enemyId}-collector.webp`);assert.equal(a.attrs['aria-hidden'],'true');assert.equal(c.disabled,i>1);assert.ok(c.attrs['aria-label'].includes(names[i]));assert.ok(c.textContent.includes(`Enemy Lv ${enemies[i].level}`));
  assert.ok(!p.attrs['data-collector-ready']);a.events.load();assert.equal(p.attrs['data-collector-ready'],'true');a.events.error();assert.equal(p.attrs['data-collector-ready'],'false');
  if(!c.disabled){c.click();assert.equal(calls.at(-1)[1].routeNode,n.id);}
 }
 assert.match(css,/route-node \.monster-portrait\[data-card-scene="introduction"\] \{aspect-ratio:2\/3/);
});


test('Blackened Treeline collector images map canonical encounters only; fallback, rewards, locks, guardian role and actions stay intact',()=>{
 const area=expandedAreas.find(a=>a.id==='blackened_treeline');
 const a={...area,status:'available',completed:1,enemies:area.enemies.map((m,i)=>({...m,status:i===0?'cleared':i===1?'available':'locked',xpReward:m.xp,goldReward:m.gold}))};
 const list=cards(render.renderExpandedAreaBoard(null,{character:hero,expanded:{enabled:true}},a));assert.equal(list.length,5);
 for(let i=0;i<5;i++){const m=a.enemies[i],c=list[i],p=portrait(c),art=p.children[3];assert.equal(p.children[2].text,m.name);assert.equal(p.children[1].attrs.src,`/art/${m.id}.webp`);assert.equal(art.attrs.src,`/art/card-${m.id}-collector.webp`);assert.equal(art.attrs['aria-hidden'],'true');assert.equal(c.disabled,i>1);assert.ok(c.attrs['aria-label'].includes(m.name));assert.ok(c.textContent.includes(`${m.xp} XP · ${m.gold} Gold`));assert.ok(p.cls.includes(i===4?'monster-role-boss':'monster-role-standard'));art.events.load();assert.equal(p.attrs['data-collector-ready'],'true');art.events.error();assert.equal(p.attrs['data-collector-ready'],'false');if(!c.disabled){c.click();assert.equal(calls.at(-1)[1].enemyId,m.id);assert.equal(calls.at(-1)[1].areaId,a.id);}}
 for(const other of [...expandedAreas,...frontierAreas].filter(a=>!['blackened_treeline','drowned_hollow','fallen_ruins','briars_and_bone','forgotten_barrow','frostveil_pass','glacial_basin','winter_citadel','ashen_fissures','obsidian_descent','abyssal_gate','demon_trials'].includes(a.id))){const board={...other,status:'available',completed:0,enemies:other.enemies.map(m=>({...m,status:'available'}))};const rendered=cards(render.renderExpandedAreaBoard(null,{character:hero,expanded:{enabled:true}},board));if(other.id==='obsidian_descent'){assert.equal(rendered.length,other.enemies.length);for(let i=0;i<rendered.length;i++){const p=portrait(rendered[i]);assert.equal(p.children.length,4);assert.equal(p.children[3].attrs.src,`/art/card-${other.enemies[i].id}-collector.webp`);}}else assert.ok(rendered.every(c=>portrait(c).children.length===3));}
 assert.match(css,/route-node \.monster-portrait\[data-card-scene="blackened_treeline"\] \{aspect-ratio:2\/3/);
});


test('Drowned Hollow collector images map canonical encounters only; fallback, rewards, locks, guardian role and actions stay intact',()=>{
 const area=expandedAreas.find(a=>a.id==='drowned_hollow');
 const a={...area,status:'available',completed:1,enemies:area.enemies.map((m,i)=>({...m,status:i===0?'cleared':i===1?'available':'locked',xpReward:m.xp,goldReward:m.gold}))};
 const list=cards(render.renderExpandedAreaBoard(null,{character:hero,expanded:{enabled:true}},a));assert.equal(list.length,5);
 for(let i=0;i<5;i++){const m=a.enemies[i],c=list[i],p=portrait(c),art=p.children[3];assert.equal(p.children[2].text,m.name);assert.equal(p.children[1].attrs.src,`/art/${m.id}.webp`);assert.equal(art.attrs.src,`/art/card-${m.id}-collector.webp`);assert.equal(art.attrs['aria-hidden'],'true');assert.equal(c.disabled,i>1);assert.ok(c.attrs['aria-label'].includes(m.name));assert.ok(c.textContent.includes(`${m.xp} XP · ${m.gold} Gold`));assert.ok(p.cls.includes(i===4?'monster-role-boss':'monster-role-standard'));art.events.load();assert.equal(p.attrs['data-collector-ready'],'true');art.events.error();assert.equal(p.attrs['data-collector-ready'],'false');if(!c.disabled){c.click();assert.equal(calls.at(-1)[1].enemyId,m.id);assert.equal(calls.at(-1)[1].areaId,a.id);}}
 for(const other of [...expandedAreas,...frontierAreas].filter(a=>!['blackened_treeline','drowned_hollow','fallen_ruins','briars_and_bone','forgotten_barrow','frostveil_pass','glacial_basin','winter_citadel','ashen_fissures','obsidian_descent','abyssal_gate','demon_trials'].includes(a.id))){const board={...other,status:'available',completed:0,enemies:other.enemies.map(m=>({...m,status:'available'}))};const rendered=cards(render.renderExpandedAreaBoard(null,{character:hero,expanded:{enabled:true}},board));if(other.id==='obsidian_descent'){assert.equal(rendered.length,other.enemies.length);for(let i=0;i<rendered.length;i++){const p=portrait(rendered[i]);assert.equal(p.children.length,4);assert.equal(p.children[3].attrs.src,`/art/card-${other.enemies[i].id}-collector.webp`);}}else assert.ok(rendered.every(c=>portrait(c).children.length===3));}
 assert.match(css,/route-node \.monster-portrait\[data-card-scene="drowned_hollow"\] \{aspect-ratio:2\/3/);
});


test('Fallen Ruins collector images map canonical encounters only; fallback, rewards, locks, guardian role and actions stay intact',()=>{
 const area=expandedAreas.find(a=>a.id==='fallen_ruins');
 const a={...area,status:'available',completed:1,enemies:area.enemies.map((m,i)=>({...m,status:i===0?'cleared':i===1?'available':'locked',xpReward:m.xp,goldReward:m.gold}))};
 const list=cards(render.renderExpandedAreaBoard(null,{character:hero,expanded:{enabled:true}},a));assert.equal(list.length,5);
 for(let i=0;i<5;i++){const m=a.enemies[i],c=list[i],p=portrait(c),art=p.children[3];assert.equal(p.children[2].text,m.name);assert.equal(p.children[1].attrs.src,`/art/${m.id}.webp`);assert.equal(art.attrs.src,`/art/card-${m.id}-collector.webp`);assert.equal(art.attrs['aria-hidden'],'true');assert.equal(c.disabled,i>1);assert.ok(c.attrs['aria-label'].includes(m.name));assert.ok(c.textContent.includes(`${m.xp} XP · ${m.gold} Gold`));assert.ok(p.cls.includes(i===4?'monster-role-boss':'monster-role-standard'));art.events.load();assert.equal(p.attrs['data-collector-ready'],'true');art.events.error();assert.equal(p.attrs['data-collector-ready'],'false');if(!c.disabled){c.click();assert.equal(calls.at(-1)[1].enemyId,m.id);assert.equal(calls.at(-1)[1].areaId,a.id);}}
 for(const other of [...expandedAreas,...frontierAreas].filter(a=>!['blackened_treeline','drowned_hollow','fallen_ruins','briars_and_bone','forgotten_barrow','frostveil_pass','glacial_basin','winter_citadel','ashen_fissures','obsidian_descent','abyssal_gate','demon_trials'].includes(a.id))){const board={...other,status:'available',completed:0,enemies:other.enemies.map(m=>({...m,status:'available'}))};const rendered=cards(render.renderExpandedAreaBoard(null,{character:hero,expanded:{enabled:true}},board));if(other.id==='obsidian_descent'){assert.equal(rendered.length,other.enemies.length);for(let i=0;i<rendered.length;i++){const p=portrait(rendered[i]);assert.equal(p.children.length,4);assert.equal(p.children[3].attrs.src,`/art/card-${other.enemies[i].id}-collector.webp`);}}else assert.ok(rendered.every(c=>portrait(c).children.length===3));}
 assert.match(css,/route-node \.monster-portrait\[data-card-scene="fallen_ruins"\] \{aspect-ratio:2\/3/);
});


test('Disabled controls use a normal arrow, not a loading cursor; enabled buttons retain pointer',()=>{
 assert.doesNotMatch(css,/cursor\s*:\s*(wait|progress|not-allowed)\b/);
 assert.match(css,/button:disabled,button:disabled \*,input:disabled,select:disabled,textarea:disabled \{cursor:default;\}/);
 assert.match(css,/button \{[^}]*cursor: pointer;/);
});


test('Briars collector images map all five canonical encounters with rewards, locks, guardian role, action identity and load fallback',()=>{
 const area=expandedAreas.find(a=>a.id==='briars_and_bone');
 const a={...area,status:'available',completed:1,enemies:area.enemies.map((m,i)=>({...m,status:i===0?'cleared':i===1?'available':'locked',xpReward:m.xp,goldReward:m.gold}))};
 const list=cards(render.renderExpandedAreaBoard(null,{character:hero,expanded:{enabled:true}},a));assert.equal(list.length,5);
 for(let i=0;i<5;i++){const m=a.enemies[i],c=list[i],p=portrait(c),art=p.children[3];assert.equal(p.children[2].text,m.name);assert.equal(p.children[1].attrs.src,`/art/${m.id}.webp`);assert.equal(art.attrs.src,`/art/card-${m.id}-collector.webp`);assert.equal(art.attrs['aria-hidden'],'true');assert.equal(c.disabled,i>1);assert.ok(c.attrs['aria-label'].includes(m.name));assert.ok(c.textContent.includes(`${m.xp} XP · ${m.gold} Gold`));assert.ok(p.cls.includes(i===4?'monster-role-boss':'monster-role-standard'));art.events.load();assert.equal(p.attrs['data-collector-ready'],'true');art.events.error();assert.equal(p.attrs['data-collector-ready'],'false');if(!c.disabled){c.click();assert.equal(calls.at(-1)[1].enemyId,m.id);assert.equal(calls.at(-1)[1].areaId,a.id);}}
});

test('Forgotten Barrow collector images map all five canonical encounters with rewards, locks, guardian role, action identity and load fallback',()=>{
 const area=expandedAreas.find(a=>a.id==='forgotten_barrow');
 const a={...area,status:'available',completed:1,enemies:area.enemies.map((m,i)=>({...m,status:i===0?'cleared':i===1?'available':'locked',xpReward:m.xp,goldReward:m.gold}))};
 const list=cards(render.renderExpandedAreaBoard(null,{character:hero,expanded:{enabled:true}},a));assert.equal(list.length,5);
 for(let i=0;i<5;i++){const m=a.enemies[i],c=list[i],p=portrait(c),art=p.children[3];assert.equal(p.children[2].text,m.name);assert.equal(p.children[1].attrs.src,`/art/${m.id}.webp`);assert.equal(art.attrs.src,`/art/card-${m.id}-collector.webp`);assert.equal(art.attrs['aria-hidden'],'true');assert.equal(c.disabled,i>1);assert.ok(c.attrs['aria-label'].includes(m.name));assert.ok(c.textContent.includes(`${m.xp} XP · ${m.gold} Gold`));assert.ok(p.cls.includes(i===4?'monster-role-boss':'monster-role-standard'));art.events.load();assert.equal(p.attrs['data-collector-ready'],'true');art.events.error();assert.equal(p.attrs['data-collector-ready'],'false');if(!c.disabled){c.click();assert.equal(calls.at(-1)[1].enemyId,m.id);assert.equal(calls.at(-1)[1].areaId,a.id);}}
});

test('Repeatable bounties reuse the correct regional collector artwork for all five hunts and preserve live bounty identities and locks',()=>{
 const hunts=huntContracts.map((h,i)=>({...h,name:h.enemy.name,level:h.enemy.level,regionName:h.areaId,xpReward:h.enemy.xp,goldReward:h.enemy.gold,status:i===4?'locked':'available'}));
 const list=cards(render.renderRepeatableHunts(null,{character:hero,hunts}));assert.equal(list.length,5);
 for(let i=0;i<5;i++){const h=hunts[i],c=list[i],p=portrait(c);assert.equal(c.children[0].text,`BOUNTY · LV ${h.level}`);assert.equal(p.children[2].text,h.name);assert.equal(p.children[1].attrs.src,`/art/${h.enemyId}.webp`);assert.ok(c.textContent.includes(h.title));assert.ok(c.textContent.includes(`${h.xpReward} XP · ${h.goldReward} Gold`));assert.equal(c.disabled,i===4);{const art=p.children[3];assert.equal(art.attrs.src,`/art/card-${h.enemyId}-collector.webp`);art.events.load();assert.equal(p.attrs['data-collector-ready'],'true');art.events.error();assert.equal(p.attrs['data-collector-ready'],'false');if(!c.disabled){c.click();assert.equal(calls.at(-1)[1].huntId,h.id);}}}
 assert.match(css,/hunt-contract-card \.monster-portrait \{aspect-ratio:2\/3/);
});

 test('Bonebound Archer bounty remains selectable when its region unlocks',()=>{
 const hunts=huntContracts.map(h=>({...h,name:h.enemy.name,level:h.enemy.level,regionName:h.areaId,xpReward:h.enemy.xp,goldReward:h.enemy.gold,status:'available'}));
 const list=cards(render.renderRepeatableHunts(null,{character:hero,hunts}));const h=hunts[4],c=list[4];assert.equal(h.enemyId,'bonebound_archer');assert.equal(c.disabled,false);assert.equal(portrait(c).children[3].attrs.src,'/art/card-bonebound_archer-collector.webp');c.click();assert.equal(calls.at(-1)[1].huntId,h.id);
 });

 test('Frostveil Pass environment is premium on entry and encounter board with fallback; entry gates stay intact',()=>{
 const area=frontierAreas[0], expected='/art/area-frostveil_pass-premium.webp',fallback='/art/area-frostveil_pass-placeholder.svg';
 for(const status of ['locked','available','cleared']){
 const a={...area,status,completed:status==='cleared'?5:0,total:5,enemies:area.enemies.map((m,i)=>({...m,status:i===0?'available':'locked',xpReward:m.xp,goldReward:m.gold,placeholderArt:true}))};
 const data={character:hero,expanded:{beyond:{name:'The Frostveil Marches',eligible:status!=='locked',priorComplete:true,areas:[a]}}};
 const f=render.renderFrontier(null,data),img=f.all(e=>e.cls==='frontier-landscape')[0];assert.equal(img.attrs.src,expected);assert.equal(img.attrs.fallback,fallback);assert.equal(f.all(e=>e.tag==='button').at(-1).disabled,status==='locked');
 const board=render.renderExpandedAreaBoard(null,data,a),banner=board.all(e=>e.cls==='area-board-art')[0];assert.equal(banner.attrs.src,expected);assert.equal(banner.attrs.fallback,fallback);
 if(status==='locked')assert.equal(cards(board).length,0);else assert.equal(cards(board).length,5);
 }
 });


test('Frostveil collector cards keep canonical names, sequential gates, rewards, actions and separate battle fallback',()=>{
 const area=frontierAreas[0], c={...hero,level:24};
 const a={...area,status:'available',completed:1,enemies:area.enemies.map((m,i)=>({...m,status:i===0?'cleared':i===1?'available':'locked',xpReward:m.xp,goldReward:m.gold,reward:frontierRewards[m.id],placeholderArt:false}))};
 const list=cards(render.renderExpandedAreaBoard(null,{character:c,expanded:{enabled:true}},a));assert.equal(list.length,5);
 for(let i=0;i<5;i++){const m=a.enemies[i],b=list[i],p=portrait(b),art=p.children[3];assert.equal(p.children[2].text,m.name);assert.equal(p.children[1].attrs.src,`/art/${m.id}.webp`);assert.equal(art.attrs.src,`/art/card-${m.id}-collector.webp`);assert.equal(art.attrs['aria-hidden'],'true');assert.equal(b.disabled,i>1);assert.ok(b.attrs['aria-label'].includes(m.name));assert.ok(b.textContent.includes(`${m.xp} XP · ${m.gold} Gold`));assert.doesNotMatch(b.textContent,/requires player level|player level required|level locked/i);assert.ok(b.textContent.includes(`Enemy Lv ${m.level}`));if(m.reward)assert.ok(b.textContent.includes(m.reward.name));assert.ok(p.cls.includes(i===4?'monster-role-boss':'monster-role-standard'));assert.ok(!b.textContent.includes('TEMPORARY ART'));art.events.load();assert.equal(p.attrs['data-collector-ready'],'true');art.events.error();assert.equal(p.attrs['data-collector-ready'],'false');if(!b.disabled){b.click();assert.equal(calls.at(-1)[1].enemyId,m.id);assert.equal(calls.at(-1)[1].areaId,a.id);}}
 assert.match(css,/route-node \.monster-portrait\[data-card-scene="frostveil_pass"\] \{aspect-ratio:2\/3/);
});

test('Glacier collector cards keep canonical names, sequential gates, rewards, actions and separate battle fallback',()=>{
 const area=frontierAreas[1], c={...hero,level:24};
 const a={...area,status:'available',completed:1,enemies:area.enemies.map((m,i)=>({...m,status:i===0?'cleared':i===1?'available':'locked',xpReward:m.xp,goldReward:m.gold,reward:frontierRewards[m.id],placeholderArt:false}))};
 const list=cards(render.renderExpandedAreaBoard(null,{character:c,expanded:{enabled:true}},a));assert.equal(list.length,5);
 for(let i=0;i<5;i++){const m=a.enemies[i],b=list[i],p=portrait(b),art=p.children[3];assert.equal(p.children[2].text,m.name);assert.equal(p.children[1].attrs.src,`/art/${m.id}.webp`);assert.equal(art.attrs.src,`/art/card-${m.id}-collector.webp`);assert.equal(art.attrs['aria-hidden'],'true');assert.equal(b.disabled,i>1);assert.ok(b.attrs['aria-label'].includes(m.name));assert.ok(b.textContent.includes(`${m.xp} XP · ${m.gold} Gold`));assert.doesNotMatch(b.textContent,/requires player level|player level required|level locked/i);assert.ok(b.textContent.includes(`Enemy Lv ${m.level}`));if(m.reward)assert.ok(b.textContent.includes(m.reward.name));assert.ok(p.cls.includes(i===4?'monster-role-boss':'monster-role-standard'));assert.ok(!b.textContent.includes('TEMPORARY ART'));art.events.load();assert.equal(p.attrs['data-collector-ready'],'true');art.events.error();assert.equal(p.attrs['data-collector-ready'],'false');if(!b.disabled){b.click();assert.equal(calls.at(-1)[1].enemyId,m.id);assert.equal(calls.at(-1)[1].areaId,a.id);}}
 assert.match(css,/route-node \.monster-portrait\[data-card-scene="glacial_basin"\] \{aspect-ratio:2\/3/);
});

test('Glacier and Citadel use dedicated environments in map and area board',()=>{
 for(const area of frontierAreas.slice(1,3))for(const status of ['locked','available','cleared']){
 const a={...area,status,completed:status==='cleared'?5:0,total:5,enemies:area.enemies.map((m,i)=>({...m,status:i===0?'available':'locked',xpReward:m.xp,goldReward:m.gold}))};
 const data={character:hero,expanded:{beyond:{name:'The Frostveil Marches',eligible:status!=='locked',areas:[a]}}};
 const expected=`/art/area-${area.id}-premium.webp`,fallback=`/art/area-${area.id}-placeholder.svg`;
 const f=render.renderFrontier(null,data),img=f.all(e=>e.cls==='frontier-landscape')[0];assert.equal(img.attrs.src,expected);assert.equal(img.attrs.fallback,fallback);
 assert.equal(f.all(e=>e.tag==='button').at(-1).disabled,status==='locked');
 const board=render.renderExpandedAreaBoard(null,data,a),banner=board.all(e=>e.cls==='area-board-art')[0];assert.equal(banner.attrs.src,expected);assert.equal(banner.attrs.fallback,fallback);
 }
 assert.match(css,/\.battlefield\[data-area-id="glacial_basin"\]\{[^}]*area-glacial_basin-premium\.webp[^}]*area-glacial_basin-placeholder\.svg/);
});

test('Citadel collector cards keep canonical names, sequential gates, rewards, actions and separate battle fallback',()=>{
 const area=frontierAreas[2], c={...hero,level:24};
 const a={...area,status:'available',completed:1,enemies:area.enemies.map((m,i)=>({...m,status:i===0?'cleared':i===1?'available':'locked',xpReward:m.xp,goldReward:m.gold,reward:frontierRewards[m.id],placeholderArt:false}))};
 const list=cards(render.renderExpandedAreaBoard(null,{character:c,expanded:{enabled:true}},a));assert.equal(list.length,5);
 for(let i=0;i<5;i++){const m=a.enemies[i],b=list[i],p=portrait(b),art=p.children[3];assert.equal(p.children[2].text,m.name);assert.equal(p.children[1].attrs.src,`/art/${m.id}.webp`);assert.equal(art.attrs.src,`/art/card-${m.id}-collector.webp`);assert.equal(art.attrs['aria-hidden'],'true');assert.equal(b.disabled,i>1);assert.ok(b.attrs['aria-label'].includes(m.name));assert.ok(b.textContent.includes(`${m.xp} XP · ${m.gold} Gold`));assert.doesNotMatch(b.textContent,/requires player level|player level required|level locked/i);assert.ok(b.textContent.includes(`Enemy Lv ${m.level}`));if(m.reward)assert.ok(b.textContent.includes(m.reward.name));assert.ok(p.cls.includes(i===4?'monster-role-boss':'monster-role-standard'));assert.ok(!b.textContent.includes('TEMPORARY ART'));art.events.load();assert.equal(p.attrs['data-collector-ready'],'true');art.events.error();assert.equal(p.attrs['data-collector-ready'],'false');if(!b.disabled){b.click();assert.equal(calls.at(-1)[1].enemyId,m.id);assert.equal(calls.at(-1)[1].areaId,a.id);}}
 assert.match(css,/route-node \.monster-portrait\[data-card-scene="winter_citadel"\] \{aspect-ratio:2\/3/);
});

test('Winter Citadel active battlefield and portrait use dedicated artwork with placeholder fallback',()=>{
 assert.match(css,/\.battlefield\[data-area-id="winter_citadel"\]\s*\{[^}]*area-winter_citadel-premium\.webp[^}]*area-winter_citadel-placeholder\.svg/);
 assert.match(css,/data-card-scene="winter_citadel"[^}]*area-winter_citadel-premium\.webp/);
});
