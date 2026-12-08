// Stage 09.6H HF1: replace obsolete Stage 09.3a player-level gates with
// the user-approved victory-only rule. Tests exercise actual handlers and UI.
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID,createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {openDatabase} from '../src/db.mjs';
import {createCombat} from '../src/combat.mjs';
import {expandedAreas} from '../src/expanded-areas.mjs';
import {frontierAreas,frontierSnapshot} from '../src/frontier.mjs';
import {routeNodes} from '../src/route.mjs';
const origin='http://127.0.0.1:8787',now=1700000000000,token='a'.repeat(64);
function fixture(){
 const db=openDatabase(':memory:'),id=randomUUID();
 db.exec("INSERT INTO accounts(id) VALUES('a'); INSERT INTO credentials(account_id,username,salt,password_hash) VALUES('a','auser','"+'0'.repeat(32)+"','"+'0'.repeat(128)+"')");
 db.prepare('INSERT INTO sessions(token_hash,account_id,expires_at) VALUES(?,?,?)').run(createHash('sha256').update(token).digest('hex'),'a',now+60000);
 db.prepare('INSERT INTO characters(id,account_id,name,class_id,level,health,mana) VALUES(?,?,?,?,1,100,100)').run(id,'a','Test Hero','assassin');
 const combat=createCombat(db,{clock:()=>now,expandedEnabled:true,rng:()=>0});
 const call=(path,body)=>combat(new Request(origin+path,{method:body?'POST':'GET',headers:{cookie:'ashen_session='+token,...(body?{origin,'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})}),path.split('?')[0],(payload,status=200)=>new Response(JSON.stringify(payload),{status}));
 const win=(enemy,area=null,route=null)=>db.prepare('INSERT INTO combat_encounters(id,start_request_id,character_id,enemy_id,enemy_name,enemy_level,enemy_health,enemy_max_health,enemy_attack,enemy_defense,enemy_evasion,xp_reward,gold_reward,status,area_id,route_node) VALUES(?,?,?,?,?,1,0,10,1,1,0,0,0,?,?,?)').run(randomUUID(),randomUUID(),id,enemy,enemy,'victory',area,route);
 const clearWilds=()=>{for(const n of routeNodes)win(n.enemyId,null,n.id);for(const a of expandedAreas)for(const e of a.enemies)win(e.id,a.id);};
 return {db,id,call,win,clearWilds};
}
test('Frontier handler admits a level-one hero only to the next earned encounter; victories, not levels, unlock the route',async()=>{
 const {db,id,call,win,clearWilds}=fixture();try{
 const start=(area,index)=>call('/api/combat/start',{characterId:id,areaId:area.id,enemyId:area.enemies[index].id,requestId:randomUUID()});
 const [pass,glacier,citadel]=frontierAreas;
 assert.equal((await start(pass,0)).status,409,'prior map still required');clearWilds();
 for(const area of [pass,glacier,citadel]){
  for(let i=0;i<area.enemies.length;i++){
   if(i<4)assert.equal((await start(area,i+1)).status,409,'cannot skip');
   const response=await start(area,i);assert.equal(response.status,201,await response.clone().text());const enc=(await response.json()).encounter;assert.equal(enc.enemy.id,area.enemies[i].id);
   const fled=await call('/api/combat/action',{characterId:id,encounterId:enc.id,expectedTurn:enc.turn,action:'flee',requestId:randomUUID()});assert.equal(fled.status,200,await fled.clone().text());assert.equal((await fled.json()).encounter.status,'fled');
   if(i<4)assert.equal((await start(area,i+1)).status,409,'flee does not unlock next enemy');
   win(area.enemies[i].id,area.id); // Controlled history fixture, not a balance test.
  }
 }
 assert.equal(db.prepare('SELECT level FROM characters WHERE id=?').get(id).level,1);
 const q=frontierSnapshot(db,id,true,null).route.find(n=>n.id==='class_advancement');assert.equal(q.levelMet,false);assert.equal(q.quest.canAccept,false);assert.equal(q.optional,true);
 }finally{db.close();}
});
class E{constructor(tag,text='',cls=''){Object.assign(this,{tag,text:text??'',cls,children:[],attrs:{},disabled:false});}append(...children){this.children.push(...children);}setAttribute(k,v){this.attrs[k]=v;}addEventListener(){}get textContent(){return [this.text,...this.children.map(e=>e.textContent)].join(' ');}all(f){return [...(f(this)?[this]:[]),...this.children.flatMap(e=>e.all(f))];}}
const node=(...x)=>new E(...x),calls=[];
const app=readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
const ctx={node,image:()=>node('img'),makeButton:(t,click,cls)=>Object.assign(node('button',t,cls),{click}),enemyCardArtPath:id=>'/art/'+id+'.webp',battleEnemyFallbacks:{},worldMapModes:new Map(),loadCombatPanel:()=>{},requestId:()=> 'req',postCombat:(...args)=>calls.push(args),towerRewardPreview:r=>node('span',r.name),monsterPortrait:(art,name)=>node('span',name)};
const render=runInNewContext(app.slice(app.indexOf('function renderExpandedAreaBoard('),app.indexOf('function towerPageState('))+'\nrenderExpandedAreaBoard',ctx);
test('Frontier board shows enemy levels as difficulty and enables the earned next challenge at any player level',()=>{
 const {db,id,win}=fixture();try{
 for(const area of frontierAreas){
  win(area.enemies[0].id,area.id);
  const a=frontierSnapshot(db,id,true,null).areas.find(x=>x.id===area.id);
  assert.equal(a.status,'available');
  const data={character:{id,level:1,stats:{health:100}},expanded:{enabled:true}};
  const board=render(null,data,a),cards=board.all(e=>e.cls.split(' ').includes('monster-card'));
  assert.equal(cards.length,5);assert.deepEqual(cards.map(e=>e.disabled),[false,false,true,true,true]);
  assert.match(cards[1].textContent,new RegExp('Enemy Lv '+area.enemies[1].level));assert.doesNotMatch(board.textContent,/player level|required level|level locked|XP to unlock/i);
  assert.match(cards[2].textContent,/Defeat the previous creature/);cards[1].click();assert.equal(calls.at(-1)[1].enemyId,area.enemies[1].id);assert.equal(calls.at(-1)[1].areaId,area.id);
  for(const e of area.enemies.slice(1))win(e.id,area.id);
 }
 }finally{db.close();}
});
test('Frontier board keeps territory, active battle, defeated hero and content-disabled locks',()=>{
 const {db,id}=fixture();try{
 const snapshot=frontierSnapshot(db,id,true,null),a=snapshot.areas[0],data={character:{id,level:100,stats:{health:100}},expanded:{enabled:true}};
 const cards=b=>b.all(e=>e.cls.split(' ').includes('monster-card'));
 assert.equal(cards(render(null,data,snapshot.areas[1])).length,0);
 for(const changed of [{...data,encounter:{status:'active'}},{...data,character:{...data.character,stats:{health:0}}},{...data,expanded:{enabled:false}}])assert.ok(cards(render(null,changed,a)).every(b=>b.disabled));
 }finally{db.close();}
});
