import test from 'node:test';
import assert from 'node:assert/strict';
import {skillHitChance} from '../src/combat.mjs';
import {equipmentSnapshot} from '../src/equipment.mjs';
import {openDatabase} from '../src/db.mjs';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const app=readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
const css=readFileSync(new URL('../public/style.css',import.meta.url),'utf8');
test('Skill chance grows with Dexterity and accuracy bonuses, retains evasion and stays bounded',()=>{
 assert.ok(skillHitChance(150,.18)>skillHitChance(0,.18));assert.ok(skillHitChance(100,.25)<skillHitChance(100,.05));assert.equal(skillHitChance(200,0),.99);assert.equal(skillHitChance(0,1),.78);assert.ok(skillHitChance(30,.18,{accuracy:2},{accuracyBonus:3})>skillHitChance(30,.18));
});
test('Ascension renderer expands the boss stage and renders a live Health meter, phases, warning and controls',()=>{
 const node=(tag,text,cls='')=>{const classes=new Set(cls.split(' '));classes.toggle=(n,on)=>on?classes.add(n):classes.delete(n);return {tag,text,cls,children:[],dataset:{},classList:classes,append(...x){this.children.push(...x)},setAttribute(){}}};
 const flatten=x=>[x,...x.children.flatMap(flatten)],target=node('div');
 const context={node,addBattleAtmosphere(){},makeBattleActor:()=>node('div'),addBattleEffect(){},addDamageNumber(){},renderCombatPotions:()=>node('div','potions'),meter:(label,value,max)=>node('div',`${label}: ${value}/${max}`),victoryFor:()=>null,makeButton:()=>node('button'),romanRank:()=> 'I',enemyAttackFx:{},premiumBasicFx:{}};
 const fn=runInNewContext(app.slice(app.indexOf('function renderBattleEncounter('),app.indexOf('// Stage 09.5e.14 — illustrated manual controls'))+'\nrenderBattleEncounter', {...context,renderCombatHotbar:()=>node('div','abilities')});
 fn(target,{character:{id:'hero',classId:'warrior',name:'Hero',level:50,stats:{health:900}},encounter:{status:'active',areaId:'class_advancement',turn:7,enemy:{id:'ascension_guardian',name:'The Ascension Guardian',health:2000,maxHealth:4500,level:55},bossPhase:{rank:2,heavy:true,attackName:'Runic Rupture'},lastEvents:[]}}, {type:'idle',retaliation:'none',abilityId:'basic',heroMotion:'idle',enemyMotion:'idle'},false);
 const all=flatten(target);assert.ok(all.some(x=>x.classList.has('ascension-cinematic')));assert.equal(all.find(x=>x.classList.has('ascension-arena')).dataset.phase,'2');assert.ok(all.some(x=>x.text==='Guardian vitality: 2000/4500'));assert.ok(all.some(x=>x.text==='Incoming: Runic Rupture'));assert.equal(all.filter(x=>x.classList.has('is-current')).length,1);assert.ok(all.some(x=>x.text==='abilities'));assert.match(css,/min-height:clamp\(440px,65vh,840px\)/);
});
test('Buyback snapshot retains older items for the paginated merchant screen',()=>{
 const db=openDatabase(':memory:');try{db.exec("INSERT INTO accounts(id) VALUES ('a'); INSERT INTO characters(id,account_id,name,class_id,level,health,mana) VALUES ('hero','a','Hero','assassin',50,100,30)");const insert=db.prepare('INSERT INTO equipment_buyback(id,character_id,item_id,item_name,slot,rarity,source,bonuses_json,enhancement_level,sale_price,repurchase_price) VALUES (?,?,?,?,?,?,?,?,?,?,?)');for(let n=0;n<25;n++)insert.run('sold'+n,'hero','camp_iron_weapon','Iron','weapon','common','camp_store','{"weaponPower":2}',0,20,100);assert.equal(equipmentSnapshot(db,'hero').buyback.length,25);}finally{db.close();}
});
test('Explicit map selections scroll to the ascension action, fall back to detail, and respect reduced motion',async()=>{
 const calls=[];const target={isConnected:true,classList:{add:n=>calls.push(n)}};let reduced=false,allowPrimary=true,allowRefresh=true;
 const panel={querySelector:s=>s==='.ascension-primary-action'&&allowPrimary?target:s==='.frontier-selected-detail'?target:null};
 const helper=runInNewContext(app.slice(app.indexOf('async function revealMapDestination('),app.indexOf('// The map, selected area board'))+'\nrevealMapDestination',{loadCombatPanel:async()=>allowRefresh,requestAnimationFrame:fn=>fn(),jumpToPanelTarget:(p,t,b)=>calls.push(b),window:{matchMedia:()=>({matches:reduced})}});
 await helper(panel,'.ascension-primary-action','.frontier-selected-detail');assert.deepEqual(calls,['map-destination-reveal','smooth']);
 calls.length=0;reduced=true;allowPrimary=false;await helper(panel,'.ascension-primary-action','.frontier-selected-detail');assert.deepEqual(calls,['map-destination-reveal','instant']);
 calls.length=0;allowRefresh=false;await helper(panel,'.ascension-primary-action','.frontier-selected-detail');assert.deepEqual(calls,[]);
 assert.match(app,/fight\.classList\.add\('ascension-primary-action'\)/);assert.match(app,/revealMapDestination\(panel,enters\?'\.area-adventure-board'/);
});
