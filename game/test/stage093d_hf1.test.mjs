import {DatabaseSync} from 'node:sqlite';
import {classAbility,maximumMana} from '../src/progression.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,cpSync,mkdtempSync,rmSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {once} from 'node:events';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {randomUUID,createHash} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const app=read('public/app.js');
function element(tag,text='',cls=''){return {tag,text,cls,children:[],dataset:{},listeners:{},value:'',hidden:false,disabled:false,replaceChildren(...children){this.children=children;},append(...children){this.children.push(...children);},querySelector(){return this.children[0]},addEventListener(k,v){this.listeners[k]=v},scrollIntoView(){}};}
test('Roster mounts only one adventure; new hero preference, manual switch, refresh and stale stored selection are safe',async()=>{
 const all=['character-switch','character-switcher','roster','slots','new-character','characters-panel'].map(id=>[id,element('div')]);const els=Object.fromEntries(all);
 const characters=[{id:'a',name:'Dusahri',level:31,className:'Assassin'},{id:'b',name:'Dusami',level:1,className:'Warrior'},{id:'c',name:'MageHero',level:2,className:'Mage'}];
 let roster=characters.slice(0,1),loaded=[],saved=new Map();const classSelect=element('select');
 const context={activeCharacterId:null,rosterAccountId:'account1',rosterRequest:0,rosterBusy:false,creatingCharacter:false,combatPending:new Set(),equipmentPending:new Set(),classOptions:[],classSelect,$:id=>els[id],node:element,sessionStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)},fetch:async()=>({ok:true,status:200,json:async()=>({characters:roster,classes:[],maxCharacters:3})}),renderClassGallery(){},renderPreview(){},renderCharacter(c){const card=element('article');card.append({dataset:{characterId:c.id}});return card;},loadCombatPanel:async p=>{loaded.push(p.dataset.characterId);},characterDialog:{open:false,showModal(){this.open=true;}},message:{}};
 const code=app.slice(app.indexOf('function savedCharacterSelection('),app.indexOf("classSelect.addEventListener('change'"))+'\n;({refreshCharacters,selectActiveCharacter})';
 const {refreshCharacters,selectActiveCharacter}=runInNewContext(code,context);
 await refreshCharacters();assert.equal(els.roster.children.length,1);assert.equal(loaded.at(-1),'a');
 roster=characters.slice(0,2);await refreshCharacters('b');assert.equal(els.roster.children.length,1);assert.equal(loaded.at(-1),'b');assert.equal(els['character-switch'].children.length,2);
 els['character-switch'].value='a';await els['character-switch'].listeners.change();assert.equal(loaded.at(-1),'a');assert.equal(els.roster.children.length,1);
 context.activeCharacterId=null;await refreshCharacters();assert.equal(loaded.at(-1),'a');
 roster=characters;await refreshCharacters('c');assert.equal(loaded.at(-1),'c');assert.equal(els['new-character'].hidden,true);assert.equal(els.roster.children.length,1);
 context.combatPending.add('c');els['character-switch'].value='b';await els['character-switch'].listeners.change();assert.equal(loaded.at(-1),'c');assert.equal(els['character-switch'].value,'c');context.combatPending.clear();
 context.activeCharacterId=null;saved.set('ashen-active:account1','other-account-id');assert.equal(selectActiveCharacter(characters,null).id,'a');
 roster=[];await refreshCharacters();assert.equal(els['character-switcher'].hidden,true);assert.equal(context.characterDialog.open,true);
 assert.ok(app.includes('await refreshCharacters(result.character.id)'));
 assert.ok(!app.includes('data.characters.map(renderCharacter)'));
});
test('Real server creates all six classes, starts independent encounters, and serves the exact hotfix and matching battle images',{timeout:30000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ashen-hf1-'));let child;
 try{for(const part of ['src','public','migrations'])cpSync(new URL('../'+part,import.meta.url),join(dir,part),{recursive:true});
 const socket=createServer();socket.listen(0,'127.0.0.1');await once(socket,'listening');const port=socket.address().port;await new Promise(resolve=>socket.close(resolve));
 child=spawn(process.execPath,[join(dir,'src','server.mjs')],{env:{...process.env,ASHEN_LOCAL_PORT:String(port)},stdio:['ignore','pipe','pipe']});let output='';child.stdout.on('data',c=>output+=c);child.stderr.on('data',c=>output+=c);
 const origin=`http://127.0.0.1:${port}`;let ready=false;for(let i=0;i<100;i++){try{ready=(await fetch(origin+'/api/health')).ok;}catch{}if(ready||child.exitCode!==null)break;await delay(80);}assert.ok(ready,output);
 const page=await (await fetch(origin+'/')).text();assert.match(page,/0\.9\.5-map\.62/);assert.match(page,/id="character-switch"/);assert.match(page,/id="milestone-dialog"/);assert.equal(await (await fetch(origin+'/app.js?v=095map19')).text(),app);
 const digest=b=>createHash('sha256').update(b).digest('hex');
 for(const file of ['gear-camp-iron-weapon.webp','gear-ashglass-edge.webp','gear-hollowforged-edge.webp','gear-scout-reinforced-helm.webp','gear-gilded-visor.webp','gear-sovereign-crown.webp','gear-wayfarer-padded-armor.webp','gear-wardenplate.webp','gear-sanctum-plate.webp','gear-regent-bulwark.webp','gear-pathrunner-boots.webp','gear-ascendant-striders.webp','gear-dusk-striders.webp','gear-wayfarer-silver-ring.webp','gear-veilbound-ring.webp','gear-glasswing-signet.webp','gear-amber-focus-pendant.webp','gear-inquisitor-pendant.webp']){const r=await fetch(origin+'/art/'+file);assert.equal(r.status,200);assert.match(r.headers.get('content-type'),/image\/webp/);assert.equal(digest(Buffer.from(await r.arrayBuffer())),digest(readFileSync(new URL('../public/art/'+file,import.meta.url))));}
 for(const [group,ids] of [['one',['assassin','warrior','mage']],['two',['ranger','necromancer','paladin']]]){
 let cookie='';const call=async(path,body)=>{const r=await fetch(origin+path,{method:body?'POST':'GET',headers:{...(cookie?{cookie}:{}),...(body?{origin,'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];return {status:r.status,data:await r.json()};};
 const creds={username:'hf1_'+group,password:'OnlyForTest123456'};assert.equal((await call('/api/auth/register',creds)).status,201);assert.equal((await call('/api/auth/login',creds)).status,200);
 const created=[];for(const id of ids){const r=await call('/api/characters',{name:'Hero_'+id,classId:id});assert.equal(r.status,201);const c=r.data.character;created.push(c);assert.equal(c.classId,id);
 await delay(850);const start=await call('/api/combat/start',{characterId:c.id,enemyId:'ash_wolf',requestId:randomUUID()});assert.equal(start.status,201);assert.equal(start.data.encounter.status,'active');
 const file=id==='assassin'?'hero-assassin-idle.png':`hero-${id}-battle.webp`;const art=await fetch(`${origin}/art/${file}`);assert.equal(art.status,200);assert.equal(digest(Buffer.from(await art.arrayBuffer())),digest(readFileSync(new URL('../public/art/'+file,import.meta.url))));}
 const list=await call('/api/characters');assert.equal(list.data.characters.length,3);for(const c of created){const state=await call('/api/combat?characterId='+c.id);assert.equal(state.data.character.id,c.id);assert.equal(state.data.character.classId,c.classId);assert.equal(state.data.encounter.status,'active');assert.equal(state.data.encounter.turn,0);assert.equal(state.data.character.stats.maxMana,maximumMana(c.classId,1));assert.deepEqual(state.data.ability,classAbility(c.classId,1));}
 const c=created.at(-1);const state=(await call('/api/combat?characterId='+c.id)).data;
 // The level-one Mage can legitimately one-shot the wolf with a critical hit.
 // Keep this disposable test encounter alive for the separate mastery fixture.
 const fixturePath=join(dir,'data','ashen-local.sqlite');
 const fixture=new DatabaseSync(fixturePath);try{
  assert.equal(fixture.prepare("UPDATE combat_encounters SET enemy_health=100,enemy_max_health=100 WHERE id=? AND status='active' AND turn=0").run(state.encounter.id).changes,1);
 }finally{fixture.close();}
 await delay(850);const cast=await call('/api/combat/action',{characterId:c.id,encounterId:state.encounter.id,expectedTurn:0,action:'ability',abilityId:state.ability.id,requestId:randomUUID()});
 assert.equal(cast.status,200,JSON.stringify(cast.data)+'\n'+output);assert.equal(cast.data.character.stats.mana,c.stats.mana-state.ability.manaCost);assert.equal(cast.data.encounter.status,'active');assert.equal(cast.data.encounter.turn,1);assert.ok(!cast.data.milestone);
 if(group==='one'){
  const db=new DatabaseSync(fixturePath);try{
   assert.equal(db.prepare('SELECT count(*) AS n FROM character_milestones WHERE character_id=?').get(c.id).n,0);
   db.prepare('UPDATE characters SET level=34,xp=3399,health=500,mana=150 WHERE id=?').run(c.id);
   // Never reopen a completed encounter: only prepare an existing active one.
   assert.equal(db.prepare("UPDATE combat_encounters SET enemy_health=1 WHERE id=? AND status='active' AND turn=1").run(state.encounter.id).changes,1);
  }finally{db.close();}
  const body={characterId:c.id,encounterId:state.encounter.id,expectedTurn:cast.data.encounter.turn,action:'attack',requestId:randomUUID()};
  let won;for(let i=0;i<12;i++){await delay(850);won=await call('/api/combat/action',body);assert.equal(won.status,200,JSON.stringify(won.data)+'\n'+output);if(won.data.encounter.status!=='active')break;body.expectedTurn=won.data.encounter.turn;body.requestId=randomUUID();}
  assert.equal(won.data.encounter.status,'victory');assert.equal(won.data.milestone.level.to,35);assert.equal(won.data.milestone.mastery.to,4);assert.deepEqual((await call('/api/combat?characterId='+c.id)).data.milestones,[won.data.milestone]);assert.deepEqual(await call('/api/combat/action',body),won);
 }
 
 }
 }finally{if(child&&child.exitCode===null){const done=once(child,'exit');child.kill();await done;}rmSync(dir,{recursive:true,force:true});}
});
