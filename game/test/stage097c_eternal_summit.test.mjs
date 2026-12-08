import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,mkdtempSync,rmSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {runInNewContext} from 'node:vm';
import {openDatabase} from '../src/db.mjs';
import {towerFloors,towerFloorRewards,towerSnapshot,grantTowerFloorReward} from '../src/tower.mjs';
import {frontierRewards} from '../src/frontier.mjs';
import {campStoreItems,enhancementOffer} from '../src/equipment.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const seed=db=>db.exec("INSERT INTO accounts(id) VALUES ('a'); INSERT INTO characters(id,account_id,name,class_id,level,health,mana) VALUES ('hero','a','Hero','assassin',65,1000,200);");
function fight(db,f,id,status='victory'){db.prepare(`INSERT INTO combat_encounters(id,start_request_id,character_id,enemy_id,enemy_name,enemy_level,enemy_health,enemy_max_health,enemy_attack,enemy_defense,enemy_evasion,xp_reward,gold_reward,status,turn,tower_floor) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(id,id+'-start','hero',f.id,f.name,f.level,status==='active'?f.health:0,f.health,f.attack,f.defense,f.evasion,f.xp,f.gold,status,1,f.floor);}
test('Schema 40 to 41 preserves all existing save rows, active floor 45, cooldowns and daily records on repeated opens',()=>{
 const dir=mkdtempSync(join(tmpdir(),'astral-citadel-')),file=join(dir,'save.sqlite');let db;
 try{db=new DatabaseSync(file);db.exec('PRAGMA foreign_keys=ON');for(const f of readdirSync(new URL('../migrations/',import.meta.url)).filter(f=>f.endsWith('.sql')&&Number(f.slice(0,3))<=40).sort())db.exec(read('migrations/'+f));seed(db);
 for(const f of towerFloors.slice(0,45))fight(db,f,'f'+f.floor);fight(db,towerFloors[44],'replay45','active');
 db.exec("INSERT INTO encounter_potion_usage VALUES ('replay45',1); INSERT INTO encounter_ability_cooldowns VALUES ('replay45','phantom_execution',7); INSERT INTO gemstone_vault_clears VALUES ('hero','2026-12-07','old-vault-1','normal','[]'),('hero','2026-12-07','old-vault-2','hard','[]'); INSERT INTO daily_potion_mail_claims VALUES ('hero','2026-12-07','2026-12-07T10:00:00Z'); INSERT INTO character_gems VALUES ('hero','ember_ruby',2,3); INSERT INTO character_ascension_quests(character_id,base_class_id) VALUES ('hero','assassin'); INSERT INTO character_class_advancements(character_id) VALUES ('hero'); INSERT INTO weekly_quest_claims VALUES ('hero','2026-12-07','weekly_victories');");
 const tables=db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name!='schema_migrations' ORDER BY name").all().map(x=>x.name),snapshot=()=>tables.map(t=>db.prepare('SELECT * FROM '+t+' ORDER BY 1').all());const before=snapshot();db.close();
 for(let i=0;i<2;i++){db=openDatabase(file);assert.deepEqual(snapshot(),before);assert.equal(db.prepare('SELECT max(version) v FROM schema_migrations').get().v,46);assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');assert.throws(()=>db.exec("INSERT INTO gemstone_vault_clears VALUES ('hero','2026-12-07','third','elite','[]')"));db.close();}
 }finally{try{db?.close()}catch{}rmSync(dir,{recursive:true,force:true});}
});
test('Eternal Summit progression preserves existing floor rewards, unlocks on victories without promotion and prohibits duplicate milestone rewards',()=>{
 const db=openDatabase(':memory:');try{seed(db);for(const f of towerFloors.slice(0,45))fight(db,f,'f'+f.floor);
 const snap=()=>towerSnapshot(db,'hero',{tower:{eligible:true,discovered:true}});assert.equal(snap().nextFloor,46);assert.equal(snap().chapter,7);assert.equal(snap().total,50);
 for(const f of towerFloors.slice(45,50)){assert.equal(snap().nextFloor,f.floor);assert.equal(snap().floors[f.floor-1].status,'available');assert.throws(()=>fight(db,{...f,id:towerFloors[44].id},'bad'));assert.equal(grantTowerFloorReward(db,'hero',f.floor)?.itemId,towerFloorRewards[f.floor]?.itemId);fight(db,f,'f'+f.floor);assert.equal(snap().floors[f.floor-1].xp,0);}
 assert.equal(snap().nextFloor,null);assert.equal(snap().highestCleared,50);assert.equal(db.prepare('SELECT count(*) n FROM character_items').get().n,2);db.exec('DELETE FROM character_items');assert.equal(grantTowerFloorReward(db,'hero',48),null);assert.equal(grantTowerFloorReward(db,'hero',50),null);
 }finally{db.close()}
});
test('Eternal Summit boots and weapon dominate earlier obtainable items at equal enhancement; fallback art resolves',()=>{
 const rewards=[...campStoreItems,...Object.values(frontierRewards).filter(x=>x.itemId!=='frontier_archon_treads'),...Object.values(towerFloorRewards)];const at=(item,rank)=>{const b={...item.bonuses};for(let i=0;i<rank;i++)for(const [k,v] of Object.entries(enhancementOffer({...item,enhancement_level:i}).increment))b[k]=(b[k]??0)+v;return b};
 for(const floor of [48,50]){const item=towerFloorRewards[floor];for(let rank=0;rank<=15;rank++)for(const old of rewards.filter(x=>x.slot===item.slot&&x!==item))for(const [k,v] of Object.entries(at(old,rank)))assert.ok((at(item,rank)[k]??0)>=v,`${old.name}: ${k}`);}
 const app=read('public/app.js'),routes=runInNewContext(app.slice(app.indexOf('const expandedEnemyArt='),app.indexOf('const enemyAttackFx='))+'\n({battleArtPath,battleEnemyFallbacks})',{expandedEnemyIds:[],expandedPremiumEnemyArt:{}});for(const f of towerFloors.slice(45)){const path=`/art/mob-${f.id}-placeholder.svg`;assert.equal(routes.battleArtPath('enemy',f.id),`/art/mob-${f.id}-premium.webp`);assert.equal(routes.battleEnemyFallbacks[f.id],path);assert.match(read('public'+path),/TEMPORARY ART/);assert.ok(read('src/server.mjs').includes(path));}
});
