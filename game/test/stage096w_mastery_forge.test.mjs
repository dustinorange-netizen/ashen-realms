import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {secondaryAbility,offensiveAbility} from '../src/progression.mjs';
import {openDatabase} from '../src/db.mjs';
import {savedCharacterView} from '../src/characters.mjs';
import {skillSnapshot,allocateSkill} from '../src/skills.mjs';
import {recordVictoryMilestone,milestoneHistory} from '../src/milestones.mjs';
import {journalSnapshot} from '../src/journal.mjs';
import {gemTypes} from '../src/gems.mjs';
const classes=['assassin','warrior','mage','ranger','necromancer','paladin'];
test('All 12 techniques rank at exact staggered milestones, improve power, retain tactical effects and cost discounts, never bypass branch gates',()=>{
 const skills={effects:{manaDiscount:0},branches:[{nodes:[{rank:3,name:'Attack'}]},{nodes:[{rank:3,name:'Guard'}]}]};
 for(const c of classes)for(const [fn,levels] of [[secondaryAbility,[20,35,50,65,80,95]],[offensiveAbility,[40,55,70,85,100]]]){
  const first=fn(c,levels[0],skills);assert.equal(fn(c,levels[0]-1,skills).unlocked,false);
  for(let i=0;i<levels.length;i++){
   const rank=fn(c,levels[i],skills);assert.equal(rank.rank,i+1);assert.equal(rank.maxRank,levels.length);assert.equal(rank.unlocked,true);assert.equal(rank.manaCost,first.manaCost+3*i);assert.equal(rank.powerMultiplier,first.powerMultiplier*(1+.04*i));assert.deepEqual(rank.tactical,first.tactical);assert.equal(rank.cooldownTurns,first.cooldownTurns);assert.equal(rank.nextRankLevel,levels[i+1]??null);
   assert.equal(fn(c,levels[i],{...skills,effects:{manaDiscount:3}}).manaCost,rank.manaCost-3);assert.equal(fn(c,levels[i],{...skills,branches:[{nodes:[{rank:0,name:'Attack'}]},{nodes:[{rank:0,name:'Guard'}]}]}).unlocked,false);
  }
 }
});
test('New technique mastery milestone is persisted and displays only actually unlocked rank increases',()=>{
 const db=openDatabase(':memory:');try{db.exec("INSERT INTO accounts(id) VALUES ('a'); INSERT INTO characters(id,account_id,name,class_id,level,health,mana) VALUES ('h','a','TestHero','assassin',64,1000,100)");let h=db.prepare("SELECT * FROM characters WHERE id='h'").get();for(let i=0;i<3;i++)assert.equal(allocateSkill(db,h,'assassin_1_0',i),null);const before=savedCharacterView(db,h);const prev=journalSnapshot(db,before).achievements;
 db.exec("UPDATE characters SET level=65 WHERE id='h'");h=db.prepare("SELECT * FROM characters WHERE id='h'").get();const after=savedCharacterView(db,h);const event=recordVictoryMilestone(db,{before,after,previousAchievements:prev,encounterId:'rank-event',now:Date.now()});assert.deepEqual(event.techniqueMasteries.map(m=>[m.name,m.from,m.to,m.oldCost,m.newCost]),[['Veil Cut',3,4,26,29]]);assert.deepEqual(milestoneHistory(db,'h')[0],event);assert.equal(secondaryAbility('assassin',65,skillSnapshot(db,h)).unlocked,true);
 db.exec("UPDATE characters SET level=70 WHERE id='h'");const higher=savedCharacterView(db,db.prepare("SELECT * FROM characters WHERE id='h'").get());const event2=recordVictoryMilestone(db,{before:after,after:higher,previousAchievements:journalSnapshot(db,after).achievements,encounterId:'locked-event',now:Date.now()});assert.deepEqual(event2.techniqueMasteries,[]);
 }finally{db.close()}
});
const app=readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
const node=(tag,text,cls)=>({tag,text,cls,children:[],attrs:{},append(...x){this.children.push(...x)},replaceChildren(...x){this.children=x},setAttribute(k,v){this.attrs[k]=v}});
const all=e=>[e,...e.children.flatMap(all)];
test('Forge distinguishes loose ownership, socketed gems and recipe placeholders, switches selected recipe, blocks unavailable fusion and sends only selected stack',()=>{
 const calls=[];const render=runInNewContext(app.slice(app.indexOf('const gemArtFiles='),app.indexOf('function renderCampHub('))+'\nrenderGemFusion',{node,image:(src)=>Object.assign(node('img'),{src}),makeButton:(text,click,cls)=>Object.assign(node('button',text,cls),{click}),confirm:()=>true,postEquipment:(...a)=>calls.push(a),requestId:()=> 'r'});
 const data={character:{id:'h'},equipment:{inventory:[{socket:{gemId:'swift_amber',stars:2}},{socket:{gemId:'ember_ruby',stars:4}}],gems:{types:gemTypes.map(g=>({...g,bonusesByRank:[2,4,6,8,10]})),maxStars:5,rewardSourceAvailable:true,items:[{gemId:'swift_amber',stars:1,quantity:1,canFuse:false},{gemId:'ember_ruby',stars:2,quantity:6,canFuse:true},{gemId:'ward_jade',stars:5,quantity:1,canFuse:false}]}}};const view={},root=render({},data,view),stacks=all(root).filter(e=>e.cls==='loose-gem-stack'),recipe=()=>all(root).find(e=>e.cls==='fusion-workshop'),text=e=>all(e).map(x=>x.text??'').join(' ');
 assert.equal(stacks.length,3);assert.match(text(root),/8 loose gems · 3 stacks · 2 socketed/);assert.match(text(recipe()),/6 owned/);assert.equal(calls.length,0);const fuse=()=>all(recipe()).find(x=>x.tag==='button');assert.equal(fuse().disabled,false);fuse().click();assert.equal(calls[0][1].gemId,'ember_ruby');assert.equal(calls[0][1].stars,2);
 const amber=stacks.find(s=>text(s).includes('Swift Amber'));amber.click();assert.match(text(recipe()),/Need 2 more 1★ Swift Amber/);assert.equal(fuse().disabled,true);assert.equal(all(recipe()).filter(e=>e.cls==='gem-label fusion-missing').length,2);assert.equal(view.fusionSelection,'swift_amber:1');stacks.find(s=>text(s).includes('Ward Jade')).click();assert.match(text(recipe()),/Maximum rank/);assert.equal(fuse(),undefined);
 const empty=render({}, {...data,equipment:{...data.equipment,gems:{...data.equipment.gems,items:[]}}});assert.match(text(empty),/0 loose gems · 0 stacks · 2 socketed/);assert.match(text(empty),/No loose gems yet/);assert.equal(all(empty).filter(x=>x.cls==='loose-gem-stack').length,0);assert.match(app,/Compatible Loose Gems/);assert.match(app,/same rank as socket/);assert.match(app,/node\('details',undefined,'forge-socket enhancement-transfer'\)/);
});
