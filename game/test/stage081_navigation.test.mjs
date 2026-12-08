import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const app=read('public/app.js'),css=read('public/style.css');

test('navigation stays above a single adventure viewport that swaps map/boards and battlefield',()=>{
 const combat=app.slice(app.indexOf('function renderCombatPanel'),app.indexOf('\n\n(async()=>{'));
 const navAt=combat.indexOf('adventureShell.append(adventure.navigation)');
 const battleAt=combat.indexOf('if(showBattle)renderBattleEncounter');
 const contentAt=combat.indexOf('else adventureShell.append(adventure.content)');
 assert.ok(navAt>=0&&navAt<battleAt&&battleAt<contentAt,'navigation precedes the mutually exclusive battle or selected destination');
 assert.match(combat,/const showBattle=e\?\.status==='active'\|\|\(e\?\.status==='defeat'&&c\.stats\.health<=0\)/);
 assert.match(app,/function renderWorldMap\(panel,data\)/);
 assert.match(app,/function renderExpandedAreaBoard\(panel,data,area\)/);
 assert.match(app,/worldMapModes\.set\(c\.id,'map'\)/);
 assert.doesNotMatch(app,/focusEncounterForCharacter/);
 assert.match(app,/function restoreScrollPosition\(top\)/);
 assert.match(app,/const scrollTop=window\.scrollY/);
 assert.match(app,/restoreScrollPosition\(scrollTop\)/);
 assert.match(css,/\.adventure-hub\{\s*position:sticky;top:8px;z-index:35;/);
});

test('introductory Forsaken Path is isolated in its own tab and gates the expanded World Map',()=>{
 const tabs=app.slice(app.indexOf('function renderAdventureTabs'),app.indexOf('function renderBattleEncounter'));
 assert.match(tabs,/id:'world',label:'World Map'/);
 assert.match(tabs,/id:'intro',label:'Introduction'/);
 assert.match(tabs,/locked:!prologueComplete/);
 assert.match(tabs,/if\(active==='world'&&!prologueComplete\)active='intro'/);
 assert.match(tabs,/content\.append\(renderRoute\(panel,data\)\)/);
 assert.match(tabs,/return \{navigation:section,content,primary\}/);
 assert.doesNotMatch(app.slice(app.indexOf('function renderCombatPanel'),app.indexOf('\n\n(async()=>{')),/renderRoute\(panel,data\)/);
});

test('repeatable hunts and Ashen Camp remain separate accessible tabs',()=>{
 const tabs=app.slice(app.indexOf('function renderAdventureTabs'),app.indexOf('function renderBattleEncounter'));
 assert.match(tabs,/id:'hunts',label:'Repeatable Hunts'/);
 assert.match(tabs,/id:'camp',label:'Ashen Camp'/);
 assert.match(app,/function renderRepeatableHunts\(panel,data,difficulty=/);
 assert.match(app,/function renderCampTab\(panel,data\)/);
 assert.match(app,/const services=renderCampServices\(panel,data\)/);
 assert.match(app,/renderCampHub\(panel,data,state.destination,redraw\)/);
 assert.match(css,/\.adventure-tabs\{display:grid;grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
 assert.match(css,/@media\(max-width:760px\)\{\s*\.adventure-tabs\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
});

test('active encounter preserves the selected tab and blocks new fights/equipment changes',()=>{
 const tabs=app.slice(app.indexOf('function renderAdventureTabs'),app.indexOf('function renderBattleEncounter'));
 assert.doesNotMatch(tabs,/if\(e\?\.status==='active'\)active=/);
 assert.match(app,/b\.disabled=!x\.enabled\|\|e\?\.status==='active'/);
 assert.match(app,/b\.disabled=e\?\.status==='active'\|\|c\.stats\.health<=0/);
 assert.match(app,/button\.disabled=item.owned\|\|activeEncounter\|\|c.gold<item.price/);
 assert.match(app,/sell\.disabled=item\.equipped\|\|activeEncounter/);
});
