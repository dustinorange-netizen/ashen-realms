import test from 'node:test';
import assert from 'node:assert/strict';
import {enhancementSuccessChance} from '../src/equipment.mjs';
import {openDatabase} from '../src/db.mjs';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync,readFileSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
test('Only +1 guaranteed; every subsequent enhancement chance is strictly lower',()=>{
 const chances=Array.from({length:15},(_,i)=>enhancementSuccessChance(i+1));assert.equal(chances[0],1);assert.ok(chances.slice(1).every((v,i)=>v>0&&v<chances[i]));assert.equal(chances[14],.10);
});
test('Schema 12 to 13 adds empty potion tables without modifying prior rows',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ashen092-')),path=join(dir,'old.sqlite');let db;
 try{db=new DatabaseSync(path);db.exec('PRAGMA foreign_keys=ON');for(const f of readdirSync(new URL('../migrations/',import.meta.url)).filter(f=>/^0(?:0[1-9]|1[012])_/.test(f)).sort())db.exec(readFileSync(new URL('../migrations/'+f,import.meta.url),'utf8'));
 db.exec("INSERT INTO accounts(id) VALUES ('old'); INSERT INTO characters(id,account_id,name,class_id,level,xp,gold,health,mana) VALUES ('hero','old','Hero','assassin',10,20,900,100,20); INSERT INTO character_items(id,character_id,item_id,item_name,slot,rarity,source,bonuses_json,enhancement_level) VALUES ('item','hero','test_item','Old Item','weapon','rare','quest','{\"weaponPower\":6}',3);");
 const tables=db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name!='schema_migrations'").all().map(r=>r.name);const snapshot=()=>tables.map(t=>db.prepare(`SELECT * FROM ${t}`).all().map(row=>
  t==='character_items'||t==='equipment_buyback'?Object.assign(Object.create(null),{gem_id:null,ascension_stars:0},row):row));const before=snapshot();db.close();db=openDatabase(path);assert.deepEqual(snapshot(),before);assert.equal(db.prepare('SELECT count(*) n FROM character_consumables').get().n,0);assert.equal(db.prepare('SELECT count(*) n FROM encounter_potion_usage').get().n,0);assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);db.close();db=openDatabase(path);assert.deepEqual(snapshot(),before);
 }finally{try{db?.close()}catch{}rmSync(dir,{recursive:true,force:true});}
});
