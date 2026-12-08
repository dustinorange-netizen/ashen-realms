import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,cpSync,mkdtempSync,rmSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {once} from 'node:events';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {setTimeout as delay} from 'node:timers/promises';
import {towerFloors} from '../src/tower.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const app=read('public/app.js').toString(),css=read('public/style.css').toString();
const filename='trial-tower-arena-premium.webp';
function node(tag,text,cls='') {const classes=new Set(cls.split(' '));return {tag,text,cls,children:[],dataset:{},attributes:{},classList:classes,append(...x){this.children.push(...x);},setAttribute(k,v){this.attributes[k]=v;}};}
// DOM stand-ins execute the production renderer, including result paths. No mutation or API call is needed.
function render(encounter,health=100,hunts=[]){
 const target=node('div');const context={node,addBattleAtmosphere(){},makeBattleActor:()=>node('div'),addBattleEffect(){},addDamageNumber(){},renderCombatPotions:()=>node('div'),meter:()=>node('div'),victoryFor:()=>null,makeButton:()=>node('button'),romanRank:()=> 'I',enemyAttackFx:{},premiumBasicFx:{},image:(src,alt,cls)=>node('img',alt,cls)};
 // Set.add is the one classList operation used by this renderer.
 const fn=runInNewContext(app.slice(app.indexOf('function renderBattleEncounter('),app.indexOf('function renderActivityCheck('))+'\nrenderBattleEncounter',context);
 fn(target,{character:{id:'hero',classId:'warrior',name:'Hero',level:31,stats:{health,mana:100}},encounter,tower:{floors:towerFloors},hunts,ability:{name:'Shieldbreaker',id:'shield',manaCost:8,rank:1}}, {type:'idle',retaliation:'none',abilityId:'basic',heroMotion:'idle',enemyMotion:'idle'},false);
 const battlefield=target.children[0].children.find(x=>x.cls==='battlefield');assert.ok(battlefield);return battlefield;
}
const encounter=(f,status='active')=>({id:'fight',status,turn:2,towerFloor:f?.floor??null,areaId:null,enemy:{id:f?.id??'ash_wolf',name:f?.name??'Ash Wolf',level:1,health:30,maxHealth:50},lastEvents:[]});
test('Dedicated arena renders for all 25 Tower floors, including victory and defeat, without changing elite roles',()=>{
 for(const f of towerFloors){for(const status of ['active','victory','defeat','fled']){const b=render(encounter(f,status),status==='defeat'?0:100);assert.equal(b.dataset.scene,'trial-tower');assert.equal(b.dataset.towerFloor,String(f.floor));assert.equal(b.attributes['aria-label'],`Animated Trial Tower battlefield · Floor ${f.floor}`);assert.equal(b.classList.has('battlefield-elite'),['elite','boss'].includes(f.role));assert.equal(b.dataset.areaId,undefined);}}
 assert.match(css,/\.battlefield\[data-scene="trial-tower"\]\s*\{[^}]*url\('\/art\/trial-tower-arena-premium\.webp'\)/);
});
test('Campaign, ordinary encounters, and hunt contracts keep their existing scenery',()=>{
 let b=render({...encounter(null),areaId:'frostveil_pass'});assert.equal(b.dataset.areaId,'frostveil_pass');assert.equal(b.dataset.scene,undefined);assert.equal(b.attributes['aria-label'],'Animated Frostveil Pass battlefield');
 for(const status of ['active','victory','defeat','fled']){b=render({...encounter(null,status),areaId:'frostveil_pass'},status==='defeat'?0:100);assert.equal(b.dataset.areaId,'frostveil_pass');assert.equal(b.dataset.scene,undefined);}
 assert.match(css,/\.battlefield\[data-area-id="frostveil_pass"\]\{[^}]*area-frostveil_pass-premium\.webp[^}]*area-frostveil_pass-placeholder\.svg/);
 b=render({...encounter(null),huntId:'hunt1'},100,[{id:'hunt1',areaId:'forgotten_barrow'}]);assert.equal(b.dataset.areaId,'forgotten_barrow');assert.equal(b.dataset.scene,undefined);
 b=render(encounter(null));assert.equal(b.dataset.scene,undefined);assert.equal(b.dataset.areaId,undefined);
});
test('Live HTTP delivers the exact arena WebP and cache-bumped client files',{timeout:30000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ashen-tower-arena-'));let child;
 try{for(const part of ['src','public','migrations'])cpSync(new URL('../'+part,import.meta.url),join(dir,part),{recursive:true});const socket=createServer();socket.listen(0,'127.0.0.1');await once(socket,'listening');const port=socket.address().port;await new Promise(r=>socket.close(r));child=spawn(process.execPath,[join(dir,'src','server.mjs')],{env:{...process.env,ASHEN_LOCAL_PORT:String(port)},stdio:['ignore','pipe','pipe']});let output='';child.stdout.on('data',c=>output+=c);child.stderr.on('data',c=>output+=c);const origin=`http://127.0.0.1:${port}`;let ready=false;for(let i=0;i<100;i++){try{ready=(await fetch(origin+'/api/health')).ok;}catch{}if(ready||child.exitCode!==null)break;await delay(80);}assert.ok(ready,output);
 const bytes=read('public/art/'+filename);assert.equal(bytes.toString('ascii',8,12),'WEBP');const r=await fetch(origin+'/art/'+filename);assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),'image/webp');assert.deepEqual(Buffer.from(await r.arrayBuffer()),bytes);
 for(const cls of ['assassin','warrior','mage','ranger','necromancer','paladin'])for(const id of ['0_0','0_1','0_2','1_0','1_1','1_2','primary','tactical','offensive']){const path=`/art/skill-${cls}_${id}.webp`;const art=await fetch(origin+path);assert.equal(art.status,200);assert.equal(art.headers.get('content-type'),'image/webp');assert.deepEqual(Buffer.from(await art.arrayBuffer()),read('public'+path));}
 const frost=read('public/art/area-frostveil_pass-premium.webp');assert.equal(frost.toString('ascii',8,12),'WEBP');const fr=await fetch(origin+'/art/area-frostveil_pass-premium.webp');assert.equal(fr.status,200);assert.equal(fr.headers.get('content-type'),'image/webp');assert.deepEqual(Buffer.from(await fr.arrayBuffer()),frost);
 for(const file of ['area-glacial_basin-premium.webp','gear-rimeclad-striders.webp','gear-glacier-tyrant-edge.webp','area-winter_citadel-premium.webp','gear-ironfrost-helm.webp','gear-winter-crown-plate.webp']){const b=read('public/art/'+file);assert.equal(b.toString('ascii',8,12),'WEBP');const res=await fetch(origin+'/art/'+file);assert.equal(res.status,200);assert.equal(res.headers.get('content-type'),'image/webp');assert.deepEqual(Buffer.from(await res.arrayBuffer()),b);}
 for(const id of ['citadel_snowguard', 'frozen_spellweaver', 'ironfrost_colossus', 'pale_royal_duelist', 'winter_crown']){for(const file of [`mob-${id}-premium.webp`,`card-${id}-collector.webp`]){const b=read('public/art/'+file);assert.equal(b.toString('ascii',8,12),'WEBP');const res=await fetch(origin+'/art/'+file);assert.equal(res.status,200);assert.equal(res.headers.get('content-type'),'image/webp');assert.deepEqual(Buffer.from(await res.arrayBuffer()),b);}}
 for(const file of ['frostveil-marches-travel-map.webp','frostveil-marches-travel-map.svg','frostveil-marches-route.svg']){const res=await fetch(origin+'/art/'+file);assert.equal(res.status,200);assert.match(res.headers.get('content-type'),file.endsWith('.webp')?/image\/webp/:/image\/svg\+xml/);assert.deepEqual(Buffer.from(await res.arrayBuffer()),read('public/art/'+file));}
 const favicon=await fetch(origin+'/favicon.ico');
 assert.equal(favicon.status,200);
 assert.equal(favicon.headers.get('content-type'),'image/vnd.microsoft.icon');
 assert.deepEqual(Buffer.from(await favicon.arrayBuffer()),read('public/favicon.ico'));
 assert.match(await (await fetch(origin+'/')).text(),/<link rel="icon" href="\/favicon\.ico">/);
 assert.match(await (await fetch(origin+'/')).text(),/0\.9\.5-map\.62/);for(const file of ['style.css','app.js'])assert.deepEqual(Buffer.from(await (await fetch(origin+'/'+file+'?v=095map19')).arrayBuffer()),read('public/'+file));
 }finally{if(child&&child.exitCode===null){const done=once(child,'exit');child.kill();await done;}rmSync(dir,{recursive:true,force:true});}
});
