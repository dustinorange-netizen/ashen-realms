import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,readdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {runInNewContext} from 'node:vm';
import {openDatabase} from '../src/db.mjs';
import {milestoneHistory,recordVictoryMilestone} from '../src/milestones.mjs';
import {savedCharacterView} from '../src/characters.mjs';
import {journalSnapshot} from '../src/journal.mjs';
test('Schema 16 upgrades additively, no fabricated history, rare reward history survives restart and older accomplishments are not reannounced',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ashen-milestone-')),path=join(dir,'old.sqlite');let db;
 try{db=new DatabaseSync(path);for(const file of readdirSync(new URL('../migrations/',import.meta.url)).filter(f=>f.endsWith('.sql')&&!f.startsWith('017')&&!f.startsWith('018')&&!f.startsWith('019')&&!f.startsWith('020')&&!f.startsWith('021')&&!f.startsWith('022')&&!f.startsWith('023')&&!f.startsWith('024')&&!f.startsWith('025')&&Number(f.slice(0,3))<=25).sort())db.exec(readFileSync(new URL('../migrations/'+file,import.meta.url),'utf8'));
 db.exec("INSERT INTO accounts(id) VALUES ('a'); INSERT INTO characters(id,account_id,name,class_id,level,xp,gold) VALUES ('h','a','Veteran','mage',31,42,88)");
 const old=db.prepare('SELECT * FROM characters').get();db.close();db=openDatabase(path);assert.deepEqual(db.prepare('SELECT * FROM characters').get(),old);assert.deepEqual(milestoneHistory(db,'h'),[]);
 const hero=savedCharacterView(db,old),previousAchievements=journalSnapshot(db,hero).achievements;
 const event=recordVictoryMilestone(db,{before:hero,after:hero,previousAchievements,encounterId:'test-rare',towerReward:{name:'Test Cache',rarity:'epic'},now:Date.now()});assert.equal(event.level,null);assert.equal(event.mastery,null);assert.deepEqual(event.achievements,[]);assert.deepEqual(event.rewards,[{name:'Test Cache',rarity:'epic'}]);
 db.close();db=openDatabase(path);assert.deepEqual(milestoneHistory(db,'h'),[event]);assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
 }finally{try{db.close()}catch{}rmSync(dir,{recursive:true,force:true});}
});
test('Milestone modal renders combined exact values, deduplicates live notifications, permits silent history review and ignores another hero',()=>{
 const app=readFileSync(new URL('../public/app.js',import.meta.url),'utf8');const dialog={open:false,shows:0,showModal(){this.open=true;this.shows++;},close(){this.open=false;}};
 const el=(tag,text,cls)=>({tag,text,cls,children:[],append(...x){this.children.push(...x)},replaceChildren(...x){this.children=x},setAttribute(){}});
 const content=el('div'),continueButton={addEventListener(){}},played=[];
 const context={node:el,$:id=>({'milestone-dialog':dialog,'milestone-content':content,'milestone-continue':continueButton})[id],activeCharacterId:'h',celebratedMilestones:new Set(),romanRank:n=>['','I','II','III','IV','V','VI'][n],titleBonusText:()=>'+1 Weapon Power',playCelebrationSound:e=>played.push(e.id)};
 const show=runInNewContext(app.slice(app.indexOf('function milestoneTitle('),app.indexOf('async function postCombat('))+'\nshowMilestone',context);
 const event={id:'event',characterId:'h',heroName:'Hero',level:{from:34,to:35,stats:[{key:'maxHealth',from:770,to:790},{key:'maxMana',from:143,to:146}]},mastery:{name:'Shadow Strike',from:3,to:4,oldPower:8,newPower:12,oldCost:30,newCost:33,nextRankLevel:50},achievements:[{title:'Ashborn',name:'First Blood',bonuses:{weaponPower:1}}],rewards:[{name:'Rare Blade',rarity:'legendary'}]};
 const flatten=e=>[e.text,...e.children.flatMap(flatten)].filter(Boolean).join(' ');
 show(event);const text=flatten(content);for(const expected of ['LEVEL UP!','34 → 35','770 → 790','+20','143 → 146','+3','Shadow Strike IV','30 → 33 MP','Ashborn','Rare Blade'])assert.ok(text.includes(expected),expected);assert.equal(dialog.shows,1);assert.deepEqual(played,['event']);
 dialog.close();show(event);assert.equal(dialog.shows,1);show(event,true);assert.equal(dialog.shows,2);assert.deepEqual(played,['event']);dialog.close();show({...event,id:'other',characterId:'other'});assert.equal(dialog.shows,2);
});
