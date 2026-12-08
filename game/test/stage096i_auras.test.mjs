import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {advancedClassFor} from '../src/ascension.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const app=read('public/app.js'),css=read('public/style.css');
const node=(tag,text,cls)=>({tag,text,cls,dataset:{},attrs:{},children:[],append(...x){this.children.push(...x)},setAttribute(k,v){this.attrs[k]=v}});
const image=(src,alt,cls,fallback)=>Object.assign(node('img',alt,cls),{src,fallback});
const helpers=app.slice(app.indexOf('const auraBaseClasses='),app.indexOf('function renderCharacter('));
const ctx={node,image,profileArtPath:id=>`/art/hero-${id}-portrait.webp`,artPath:(kind,id)=>`/art/hero-${id}.svg`};
const api=runInNewContext(helpers+'\n;({earnedAuraId,applyAscensionAura,ascensionPortrait})',ctx);
const classes=['assassin','warrior','mage','ranger','necromancer','paladin'];
const hero=(classId,earned=true)=>({classId,className:earned?advancedClassFor(classId).name:classId,...(earned?{advancedClassId:advancedClassFor(classId).id}:{})});
test('All six server-defined advanced classes receive distinct cosmetic layers; ordinary, mismatched and unknown classes do not',()=>{
 for(const id of classes){const c=hero(id),base=hero(id,false),expected=c.advancedClassId,host=node('div');const sprite=image('original.png','','actor-art');host.append(sprite);assert.equal(api.applyAscensionAura(host,c,'battle'),true);assert.equal(host.dataset.ascensionAura,expected);assert.equal(host.children[0],sprite);assert.equal(host.children[1].attrs['aria-hidden'],'true');assert.equal(host.children[1].children.length,2);assert.match(css,new RegExp(`\\[data-ascension-aura="${expected}"\\]`));for(const invalid of [base,{...base,className:c.className},{...base,advancedClassId:'unknown'},{...base,advancedClassId:advancedClassFor(classes.find(x=>x!==id)).id}]){const h=node('div');assert.equal(api.applyAscensionAura(h,invalid,'battle'),false);assert.equal(h.children.length,0);assert.equal(h.dataset.ascensionAura,undefined);}}
});
test('Portrait and promotion preview reuse original base class assets with cosmetic layers; no alternate animation assets needed',()=>{
 for(const id of classes){const base=api.ascensionPortrait(hero(id,false)),advanced=api.ascensionPortrait(hero(id)),preview=api.ascensionPortrait(hero(id),true);assert.equal(base.tag,'img');assert.equal(base.src,advanced.children[0].src);assert.equal(base.fallback,advanced.children[0].fallback);assert.equal(advanced.children[1].cls,'ascension-aura-layer aura-portrait');assert.match(preview.cls,/ascension-preview-portrait/);assert.equal(preview.dataset.ascensionAura,advanced.dataset.ascensionAura);}
 assert.match(app,/Preview · Aura earned on promotion/);assert.match(app,/currentPortrait\.dataset\.ascensionAura!==nextPortrait\.dataset\.ascensionAura/);assert.match(app,/picker\.dataset\.ascensionAura=character\?\.advancedClassId/);assert.match(css,/prefers-reduced-motion:reduce[^\n]*\.ascension-aura-layer[^\n]*animation:none!important/);assert.match(css,/\.ascension-aura-layer,\.ascension-aura-layer>\*\{pointer-events:none/);
});
test('Real battle renderer preserves base class animation dispatch and adds a surge only on confirmed hero actions',()=>{
 const encounter={id:'fight',status:'active',turn:1,areaId:'glacial_basin',enemy:{id:'glacier_fang',name:'Glacier Fang',level:34,health:30,maxHealth:50},lastEvents:[]};
 const render=runInNewContext(helpers+'\n'+app.slice(app.indexOf('function renderBattleEncounter('),app.indexOf('function renderActivityCheck('))+'\nrenderBattleEncounter',{...ctx,addBattleAtmosphere(){},makeBattleActor:(...args)=>Object.assign(node('div'),{args}),addAbilityEffect:()=>true,addBattleEffect(){},addDamageNumber(){},renderCombatPotions:()=>node('div'),meter:()=>node('div'),victoryFor:()=>null,makeButton:()=>node('button'),romanRank:()=> 'I',enemyAttackFx:{},premiumBasicFx:{}});
 for(const id of classes)for(const earned of [false,true])for(const action of [false,true]){const target=node('div'),c={...hero(id,earned),name:'Hero',level:50,stats:{health:100,mana:100}};render(target,{character:c,encounter,hunts:[],ability:{name:'Skill',id:'skill',manaCost:8,rank:1}}, {type:'idle',retaliation:'none',abilityId:'basic',heroMotion:'attack',enemyMotion:'idle',hasHeroAction:action},action);const b=target.children[0].children.find(x=>x.cls==='battlefield'),actor=b.children[0];assert.equal(actor.args[0],'hero');assert.equal(actor.args[1],id);assert.equal(actor.dataset.ascensionAura,earned?c.advancedClassId:undefined);assert.equal(actor.dataset.auraSurge,earned&&action?'true':undefined);assert.equal(b.children[1].dataset.ascensionAura,undefined);}
});
