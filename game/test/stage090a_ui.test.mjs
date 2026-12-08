import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const app=read('public/app.js'),css=read('public/style.css');
const page=runInNewContext(app.slice(app.indexOf('function towerPageState('),app.indexOf('function renderTowerBoard('))+'\ntowerPageState');
const compare=runInNewContext(app.slice(app.indexOf('const gearComparisonLabels='),app.indexOf('function equipmentComparison('))+'\ncompareEquipment');
test('Tower pages follow first uncleared floor, preserve manual paging, advance at boundaries, and scale beyond 25',()=>{
 let s=page(undefined,1,25);assert.equal(s.page,0);assert.equal(s.pages,3);
 s=page(s,10,25);assert.equal(s.page,0);s=page(s,11,25);assert.equal(s.page,1);
 s=page({...s,page:0},11,25);assert.equal(s.page,0);s=page(s,12,25);assert.equal(s.page,0);
 s=page(s,21,25);assert.equal(s.page,2);assert.equal(page(s,null,25).page,2);
 assert.equal(page(undefined,96,100).page,9);assert.equal(page(undefined,96,100).pages,10);
 assert.match(app,/filter\(f=>f.floor>=first&&f.floor<=last\)/);
});
test('Equipment compares same slot: gains, losses, equal, mixed, empty and equipped; no rarity score',()=>{
 const equipped=[{slot:'weapon',item:{instanceId:'a',name:'Edge',bonuses:{weaponPower:3,strength:1}}},{slot:'armor',item:{bonuses:{defense:10}}}];
 const item=bonuses=>({slot:'weapon',bonuses});
 assert.equal(compare(item({weaponPower:4,strength:1}),equipped).state,'up');
 assert.equal(compare(item({weaponPower:2,strength:1}),equipped).state,'down');
 assert.equal(compare(item({weaponPower:3,strength:1}),equipped).state,'equal');
 const mixed=compare(item({weaponPower:4}),equipped);assert.equal(mixed.state,'mixed');assert.equal(mixed.deltas.find(x=>x.key==='strength').value,-1);
 assert.equal(compare({...item({}),instanceId:'a'},equipped).state,'equipped');
 assert.equal(compare({slot:'ring',bonuses:{dexterity:1}},equipped).label,'Empty slot');
});
test('Start combat jumps to active battlefield after redraw; camp art and markers locally served',()=>{
 assert.match(app,/if\(path==='\/api\/combat\/start'&&panel.querySelector\('\.active-battle-layout'\)\)/);
 assert.match(app,/jumpToPanelTarget\(panel,panel.querySelector\('\.active-battle-layout'\)\)/);
 for(const name of ['store','rest','pack','buyback','blacksmith','hunts'])assert.ok(app.includes(`${name}:`));
 assert.ok(app.includes('title.dataset.campDestination=state.destination'));
 assert.match(read('src/server.mjs'),/ashen-camp-hub\.webp/);
 assert.ok(readFileSync(new URL('../public/art/ashen-camp-hub.webp',import.meta.url)).length>10000);
 assert.match(css,/\.battle-enemy-bonebound_archer \.actor-art \{ scale: -1 1; \}/);
});

test('Blacksmith UI and Tower reward thumbnails are wired into the camp and victory flows',()=>{
 assert.ok(app.includes("towerRewardPreview(floor.reward,floor.status==='cleared')"));
 assert.ok(app.includes('rewardFromTower(data,e.towerFloor)'));
 assert.ok(app.includes("state.destination='blacksmith'"));
 assert.ok(app.includes('/api/equipment/enhance'));
 assert.ok(css.includes('.tower-reward-preview'));
 assert.ok(css.includes('.blacksmith-item'));
});

test('Expanded camp uses full artwork, uncropped normalized hotspots and a collapsible fallback; all destinations remain',()=>{
 assert.match(css,/\.camp-visual-map\{width:100%;aspect-ratio:auto;max-width:none/);
 assert.match(css,/\.camp-map-art\{display:block;width:100%;height:auto;aspect-ratio:1672\/941;object-fit:contain/);
 assert.match(css,/@media\(max-width:760px\)\{\.camp-visual-map,\.camp-map-links\{width:100%;\}/);
 assert.ok(app.includes("['blacksmith','Blacksmith','Enhance equipment',66,76]"));
 assert.match(app,/camp-accessible-links/);assert.match(app,/ashen-camp-expanded\.webp/);assert.match(app,/Failure spends Gold but keeps your item and current level/);
 assert.match(app,/blacksmith-result/);
});
