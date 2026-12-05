import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const app=readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
const fixture=()=>{
 const events=[],pendingVictories=new Map();
 const node=(tag,text,cls)=>({tag,text,cls,children:[],append(...x){this.children.push(...x);},setAttribute(){}});
 const context={pendingVictories,node,activeCharacterId:'h',resourcePill:(kind,text)=>node('span',text),towerRewardPreview:item=>node('div',item.name),makeButton:(text,click)=>({...node('button',text),click}),renderCombatPanel:()=>events.push('board'),showMilestone:e=>events.push(e.id)};
 const api=runInNewContext(app.slice(app.indexOf('function rememberVictory('),app.indexOf('function renderBattleEncounter('))+'\n;({rememberVictory,victoryFor,acknowledgeVictory,renderVictorySummary})',context);
 const data={character:{id:'h'},encounter:{id:'fight',characterId:'h',status:'victory',enemy:{name:'Hollow Sentry'},towerFloor:11}};
 const result={encounter:data.encounter,reward:{xp:320,gold:75,levelsGained:[35]},towerReward:{name:'Rare blade'},milestone:{id:'milestone',characterId:'h'}};
 const flatten=e=>[e.text,...e.children.flatMap(flatten)].filter(Boolean).join(' ');
 return {api,context,data,result,events,flatten,panel:{isConnected:true}};
};
test('Confirmed victory uses actual receipt rewards and defers celebration until one acknowledgement',()=>{
 const {api,data,result,events,flatten,panel}=fixture();assert.equal(api.victoryFor(data),null);
 api.rememberVictory('h',result);const pending=api.victoryFor(data);const view=api.renderVictorySummary(panel,data,pending);
 for(const text of ['Hollow Sentry defeated','Floor 11','+320 XP','+75 Gold','Rare blade','Level 35 reached','Continue adventure'])assert.ok(flatten(view).includes(text),text);
 assert.deepEqual(events,[]);const button=view.children.at(-1);button.click();button.click();assert.deepEqual(events,['board','milestone']);assert.equal(api.victoryFor(data),null);
});
test('Repeat tower victory shows zero XP, no unearned drop, and stale or other hero callbacks cannot dismiss it',()=>{
 const {api,context,data,result,events,flatten,panel}=fixture();api.rememberVictory('wrong',result);assert.equal(api.victoryFor(data),null);
 api.rememberVictory('h',{encounter:data.encounter,reward:{xp:0,gold:75,levelsGained:[]}});const pending=api.victoryFor(data);const view=api.renderVictorySummary(panel,data,pending);const text=flatten(view);
 assert.match(text,/\+0 XP/);assert.match(text,/\+75 Gold/);assert.match(text,/First-clear XP already claimed/);assert.doesNotMatch(text,/Rare blade|milestone awaits/);
 assert.equal(api.victoryFor({...data,encounter:{...data.encounter,id:'other'}}),null);assert.equal(api.victoryFor({...data,character:{id:'other'}}),null);context.activeCharacterId='other';view.children.at(-1).click();assert.deepEqual(events,[]);context.activeCharacterId='h';view.children.at(-1).click();assert.deepEqual(events,['board']);
});
test('Combat receipt is saved before rendering and a victory never opens milestone early',async()=>{
 const events=[],panel={isConnected:true,querySelectorAll:()=>[],querySelector:sel=>sel==='.battle-result-layout'?{}:null,append(){},prepend(){}};
 const context={combatPending:new Set(),combatRecoveryStates:new WeakMap(),deferCombatDuringRecovery:()=>false,prepareCelebrationAudio(){},syncCharacterSwitch(){},window:{scrollY:10},node:()=>({}),fetch:async()=>({ok:true,status:200,json:async()=>({encounter:{status:'victory'},reward:{xp:10,gold:2},milestone:{id:'m'}})}),rememberVictory:()=>events.push('remember'),loadCombatPanel:async()=>events.push('render'),requestAnimationFrame:f=>f(),jumpToPanelTarget:()=>events.push('focus'),restoreScrollPosition:()=>events.push('scroll'),showMilestone:()=>events.push('early'),activeCharacterId:'h'};
 const post=runInNewContext(app.slice(app.indexOf('async function postCombat('),app.indexOf('async function postEquipment('))+'\npostCombat',context);
 await post('/api/combat/action',{characterId:'h',action:'attack'},panel);assert.deepEqual(events,['remember','render','focus']);assert.equal(context.combatPending.size,0);
});
