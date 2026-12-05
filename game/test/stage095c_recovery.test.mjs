import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const app=readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
const fixture=()=>{
 let now=1000,id=0;const timers=new Map(),calls=[];
 const node=(tag,text,css)=>{const classes=new Set();return {tag,textContent:text,css,children:[],style:{setProperty(k,v){this[k]=v;}},classList:{add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k)},append(...x){this.children.push(...x);},setAttribute(){}};};
 const context={node,combatRecoveryStates:new WeakMap(),performance:{now:()=>now},window:{matchMedia:()=>({matches:false})},setTimeout:(f,ms)=>{timers.set(++id,{f,at:now+ms});return id;},clearTimeout:id=>timers.delete(id),activeCharacterId:'hero',rosterBusy:false,creatingCharacter:false,combatPending:new Set(),equipmentPending:new Set(),document:{visibilityState:'visible',querySelector:()=>null},postCombat:(...args)=>calls.push(args)};
 const api=runInNewContext(app.slice(app.indexOf('function cancelCombatRecovery('),app.indexOf('function milestoneTitle('))+'\n;({cancelCombatRecovery,buildCombatRecovery,mountCombatRecovery,deferCombatDuringRecovery})',context);
 const panel={isConnected:true},data={character:{id:'hero',classId:'assassin'},encounter:{id:'fight',turn:4,status:'active'},fairPlay:{cooldownMs:800,cooldownRemainingMs:780}},beat={type:'retaliation',abilityId:'basic'};
 const body={characterId:'hero',encounterId:'fight',expectedTurn:4,action:'attack',requestId:'one'};
 const advance=ms=>{now+=ms;for(const [key,t] of [...timers])if(t.at<=now){timers.delete(key);t.f();}};
 const mount=(d=data,b=beat,animate=true)=>{const s=api.buildCombatRecovery(panel,d,b,animate);api.mountCombatRecovery(panel,s);return s;};
 return {api,context,panel,data,beat,body,calls,advance,mount,timers};
};
test('One manual buffered move, no early dispatch, no repeating and no cross-turn queue',()=>{
 const {api,panel,body,calls,advance,mount}=fixture();const state=mount();assert.equal(state.duration,1890);assert.equal(state.status.textContent,'Recovering · next move');
 const click=b=>api.deferCombatDuringRecovery('/api/combat/action',b,panel);
 assert.equal(click(body),true);assert.equal(state.queued,null);advance(1550);
 assert.equal(click({...body,expectedTurn:3}),true);assert.equal(state.queued,null);
 assert.equal(click(body),true);assert.equal(state.queued.requestId,'one');assert.match(state.status.textContent,/Attack queued/);
 assert.equal(click({...body,requestId:'two',action:'ability'}),true);assert.equal(state.queued.requestId,'one');
 advance(339);assert.equal(calls.length,0);advance(1);assert.equal(calls.length,1);assert.equal(calls[0][1].requestId,'one');assert.equal(state.status.textContent,'Ready');advance(10000);assert.equal(calls.length,1);assert.equal(click(body),false);
});
test('Buffered input is cancelled on replacement, switch, flee, hidden or late tab, pending action and modal',()=>{
 for(const mode of ['replace','switch','flee','hidden','late','pending','modal','logout','detached']){
  const {api,context,panel,data,body,calls,advance,mount}=fixture();const state=mount();advance(1600);api.deferCombatDuringRecovery('/api/combat/action',body,panel);assert.ok(state.queued);
  if(mode==='replace')mount({...data,encounter:{...data.encounter,turn:5}},undefined,false);
  if(mode==='switch')context.activeCharacterId='other';
  if(mode==='flee')assert.equal(api.deferCombatDuringRecovery('/api/combat/action',{...body,action:'flee'},panel),false);
  if(mode==='hidden')context.document.visibilityState='hidden';
  if(mode==='pending')context.combatPending.add('hero');
  if(mode==='modal')context.document.querySelector=()=>({open:true});
  if(mode==='logout')api.cancelCombatRecovery(panel);
  if(mode==='detached')panel.isConnected=false;
  advance(mode==='late'?5000:290);assert.equal(calls.length,0,mode);
 }
});
test('Reduced motion uses only remaining server cooldown; starts and potions are never queued',()=>{
 const {api,context,panel,data,body,calls,advance,mount}=fixture();context.window.matchMedia=()=>({matches:true});const state=mount();assert.equal(state.duration,780);advance(500);
 assert.equal(api.deferCombatDuringRecovery('/api/combat/start',{characterId:'hero'},panel),true);assert.equal(api.deferCombatDuringRecovery('/api/combat/action',{...body,action:'potion'},panel),true);assert.equal(state.queued,null);advance(280);assert.equal(calls.length,0);assert.equal(state.status.textContent,'Ready');
 const idle=mount({...data,encounter:{...data.encounter,status:'victory'},fairPlay:{cooldownMs:800,cooldownRemainingMs:0}},undefined,false);assert.equal(idle,null);
});
test('Successful combat refresh begins immediately after response, no fixed delay or speculative damage',async()=>{
 const events=[],panel={isConnected:true,querySelectorAll:()=>[],querySelector:()=>null,append(){},prepend(){}};
 const context={combatPending:new Set(),combatRecoveryStates:new WeakMap(),deferCombatDuringRecovery:()=>false,prepareCelebrationAudio(){},syncCharacterSwitch(){},window:{scrollY:10},node:()=>({}),fetch:async()=>{events.push('post');return {ok:true,status:200,json:async()=>({ok:true})};},loadCombatPanel:async()=>events.push('render'),restoreScrollPosition:()=>events.push('scroll'),setTimeout(){throw new Error('Unexpected fixed delay');},activeCharacterId:'hero'};
 const post=runInNewContext(app.slice(app.indexOf('async function postCombat('),app.indexOf('async function postEquipment('))+'\npostCombat',context);
 await post('/api/combat/action',{characterId:'hero',action:'attack'},panel);assert.deepEqual(events,['post','render','scroll']);assert.equal(context.combatPending.size,0);
});
