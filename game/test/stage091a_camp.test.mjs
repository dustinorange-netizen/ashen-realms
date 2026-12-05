import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const app=readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
const extract=(start,end)=>app.slice(app.indexOf(start),app.indexOf(end));
class Element{
 constructor(tag,text,css){this.tag=tag;this.text=text??'';this.css=css??'';this.children=[];this.dataset={};this.attrs={};this.handlers={};this.style={setProperty(){}};this.disabled=false;}
 append(...children){for(const child of children){child.parent=this;this.children.push(child);}}
 replaceWith(next){const parent=this.parent;parent.children[parent.children.indexOf(this)]=next;next.parent=parent;}
 setAttribute(key,value){this.attrs[key]=value;}
 addEventListener(event,handler){this.handlers[event]=handler;}
 click(){if(!this.disabled)this.handlers.click?.();}
 get textContent(){return this.text+this.children.map(x=>x.textContent).join(' ');}
 all(predicate){return [...(predicate(this)?[this]:[]),...this.children.flatMap(x=>x.all(predicate))];}
}
function fixture(){
 const calls=[];const node=(tag,text,css)=>new Element(tag,text,css);const root=node('root');root.querySelector=()=>null;root.querySelectorAll=()=>root.all(e=>!!e.dataset.newScope);
 const context={campStates:new Map(),node,makeButton:(label,handler,css)=>{const b=node('button',label,css);b.handlers.click=handler;return b;},document:{},image:(src,alt,css)=>node('img',alt,css),equipmentArt:(slot,alt,css)=>node('img',alt,css),resourcePill:(kind,label)=>node('span',label),requestAnimationFrame:()=>{},postEquipment:(...args)=>calls.push(args),postCombat:(...args)=>calls.push(args),requestId:()=> 'request',renderCampServices:()=>node('div','Recovery only'),renderRepeatableHunts:()=>node('div','Hunts only'),confirm:()=>true};
 const {renderCampTab,campState,renderCombatPotions,observeNewNotices,noticePending}=runInNewContext(extract('// Stage 09.5d.5 — per-hero','function renderSidebarEquipment(')+extract('function campState(','async function loadCombatPanel(')+extract('function potionArt(','function renderAdventureTabs(')+'\n;({renderCampTab,campState,renderCombatPotions,observeNewNotices,noticePending})',context);
 const inventory=Array.from({length:25},(_,i)=>({instanceId:'id'+i,name:'Gear '+i,slot:i%2?'weapon':'ring',rarity:i%2?'rare':'common',bonuses:{dexterity:1},enhancementLevel:0,enhancement:{available:true,nextLevel:1,goldCost:90,successChance:1,increment:{dexterity:1}},equipped:i===0,salePrice:15,repurchasePrice:90}));
 const data={character:{id:'hero',gold:500,stats:{health:100,maxHealth:100,mana:100,maxMana:100}},equipment:{inventory,shop:[{id:'store1',name:'Shop item',slot:'ring',rarity:'common',bonuses:{dexterity:1},price:75}],buyback:[],slots:[{id:'weapon',name:'Weapon'},{id:'ring',name:'Ring'}],equipped:[{slot:'ring',item:inventory[0]}]}};
 const render=()=>{const n=renderCampTab(root,data);if(root.children.length)root.children[0].replaceWith(n);else root.append(n);};render();
 const css=name=>root.all(e=>e.css.split(' ').includes(name));const button=label=>root.all(e=>e.tag==='button'&&e.text===label)[0];const click=label=>{assert.ok(button(label),label);button(label).click();};
 return {root,data,render,campState,calls,css,button,click,renderCombatPotions,observeNewNotices,noticePending};
}
test('Camp home only displays map and destinations; every destination replaces it and returns home',()=>{
 const f=fixture();assert.equal(f.css('camp-visual-map').length,1);assert.equal(f.css('camp-item-grid').length,0);
 for(const label of ['General Store','Blacksmith','Inventory','Camp Buyback','Rest & Recover','Contract Board']){f.click(label);assert.equal(f.css('camp-visual-map').length,0);assert.equal(f.css('camp-screen-top').length,1);f.click('← Back to Ashen Camp');assert.equal(f.css('camp-visual-map').length,1);assert.equal(f.css('camp-item-detail').length,0);}
});
test('Forge has twelve items per page, a single selected detail, correct action target and retains selection when upgraded',()=>{
 const f=fixture();f.click('Blacksmith');assert.equal(f.css('camp-item-tile').length,12);assert.equal(f.css('camp-item-detail').length,1);f.click('Next ›');assert.equal(f.css('camp-item-tile')[0].dataset.itemKey,'id12');f.css('camp-item-tile')[2].click();f.click('Enhance to +1');assert.equal(f.calls[0][0],'/api/equipment/enhance');assert.equal(f.calls[0][1].itemInstanceId,'id14');
 const item=f.data.equipment.inventory[14];item.name='+1 Gear 14';item.enhancementLevel=1;item.enhancement.nextLevel=2;f.render();assert.match(f.css('camp-item-detail')[0].textContent,/\+1 Gear 14/);assert.ok(f.button('Enhance to +2'));f.data.character.gold=0;f.render();assert.equal(f.button('Enhance to +2').disabled,true);
});
test('Inventory filtering, hiding equipped gear and sell protection work without duplicating store/forge',()=>{
 const f=fixture();f.click('Inventory');assert.equal(f.button('Unequip to sell').disabled,true);const check=f.root.all(e=>e.tag==='input'&&e.type==='checkbox')[0];check.checked=true;check.handlers.change();assert.ok(f.css('camp-item-tile').every(x=>x.dataset.itemKey!=='id0'));const slot=f.root.all(e=>e.tag==='select')[0];slot.value='weapon';slot.handlers.change();assert.ok(f.css('camp-item-tile').every(x=>x.textContent.includes('WEAPON')));f.click('Visit Blacksmith');assert.equal(f.campState('hero').destination,'blacksmith');assert.ok(f.button('Enhance to +1'));assert.equal(f.css('camp-item-detail').length,1);
});

test('Potion shop is a dedicated camp screen and purchase targets correct stock',()=>{
 const f=fixture();f.data.potions={stockLimit:99,remaining:2,limit:2,items:[{id:'health',name:'Health Potion',quantity:1,goldCost:53,restoreAmount:25},{id:'mana',name:'Mana Potion',quantity:99,goldCost:41,restoreAmount:25}]};f.render();f.click('Potion Shop');assert.equal(f.css('camp-visual-map').length,0);assert.equal(f.css('potion-shop-card').length,2);f.click('Buy 5 · 265 Gold');assert.equal(f.calls[0][0],'/api/combat/potion-buy');assert.equal(f.calls[0][1].potionId,'health');assert.equal(f.calls[0][1].quantity,5);assert.equal(f.button('Buy 1 · 41 Gold').disabled,true);f.click('← Back to Ashen Camp');assert.equal(f.css('camp-visual-map').length,1);
});
test('Combat potion controls show stock and exact usable recovery, submit current turn and disable invalid uses',()=>{
 const f=fixture();f.data.encounter={id:'fight',turn:7,status:'active'};f.data.character.stats.health=90;f.data.potions={stockLimit:99,remaining:1,limit:2,items:[{id:'health',name:'Health Potion',quantity:1,goldCost:53,restoreAmount:25},{id:'mana',name:'Mana Potion',quantity:2,goldCost:41,restoreAmount:25}]};let view=f.renderCombatPotions(f.root,f.data);let buttons=view.all(x=>x.tag==='button');assert.match(buttons[0].textContent,/×1 · \+10 HP/);assert.equal(buttons[1].disabled,true);buttons[0].click();assert.equal(f.calls[0][1].expectedTurn,7);assert.equal(f.calls[0][1].action,'potion');assert.equal(f.calls[0][1].potionId,'health');f.data.potions.remaining=0;view=f.renderCombatPotions(f.root,f.data);assert.ok(view.all(x=>x.tag==='button').every(b=>b.disabled));
});

 test('Potion shop shortcut appears before camp map, shows stock and is reachable from recovery; battle buttons expose disabled reasons',()=>{
 const f=fixture();f.data.potions={stockLimit:99,remaining:2,limit:2,items:[{id:'health',name:'Health Potion',quantity:0,goldCost:53,restoreAmount:25},{id:'mana',name:'Mana Potion',quantity:3,goldCost:41,restoreAmount:25}]};f.render();const home=f.root.children[0];assert.ok(home.children.indexOf(f.css('camp-potion-shortcut')[0])<home.children.indexOf(f.css('camp-visual-map')[0]));assert.match(f.css('camp-potion-shortcut')[0].textContent,/HP ×0 · MP ×3/);f.click('Rest & Recover');f.click('Buy Health & Mana Potions');assert.equal(f.css('potion-shop-card').length,2);f.data.encounter={id:'fight',turn:0,status:'active'};f.data.character.stats.health=50;const view=f.renderCombatPotions(f.root,f.data);assert.match(view.textContent,/Out of stock — buy at Ashen Camp/);assert.match(view.textContent,/Resource already full/);assert.ok(app.includes("if(e.status==='active')battleLayout.append(renderCombatPotions(panel,data));"));assert.ok(app.indexOf("if(e.status==='active')battleLayout.append(renderCombatPotions(panel,data));")<app.indexOf('battleLayout.append(battlefield);'));
 });

 test('New inventory items propagate a red dot to both camp inventory controls and clear individually on selection',()=>{
 const f=fixture();f.observeNewNotices(f.data);f.data.equipment.inventory.unshift({...f.data.equipment.inventory[1],instanceId:'new-item',name:'New blade',acquiredAt:'2026-12-05T12:00:00Z'});f.observeNewNotices(f.data);f.render();
 assert.equal(f.root.all(e=>e.dataset.newScope==='gear'&&e.dataset.newUnread==='true').length,2);f.click('Inventory');const tile=f.css('camp-item-tile').find(x=>x.dataset.itemKey==='new-item');assert.equal(tile.dataset.newUnread,'true');assert.ok(f.button('Mark new item viewed'));tile.click();assert.equal(f.noticePending(f.data,'gear'),false);assert.equal(f.css('camp-item-tile').find(x=>x.dataset.itemKey==='new-item').dataset.newUnread,'false');f.click('← Back to Ashen Camp');assert.equal(f.root.all(e=>e.dataset.newScope==='gear'&&e.dataset.newUnread==='true').length,0);
 });
