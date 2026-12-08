import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {journalSnapshot} from '../src/journal.mjs';
import {openDatabase} from '../src/db.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('Every canonical title has a distinct local SVG emblem explicitly registered by the server; no extra title definitions or unsafe SVG content',()=>{const db=openDatabase(':memory:');try{db.exec("INSERT INTO accounts(id) VALUES ('a')");db.exec("INSERT INTO characters(id,account_id,name,class_id,level,health,mana,gold,xp) VALUES ('h','a','HonorHero','warrior',32,100,100,0,0)");const j=journalSnapshot(db,db.prepare("SELECT * FROM characters WHERE id='h'").get());const assets=readdirSync(new URL('../public/art/',import.meta.url)).filter(x=>x.startsWith('honor-'));assert.deepEqual(assets.sort(),j.achievements.map(a=>`honor-${a.id}.svg`).sort());const hashes=new Set();for(const a of j.achievements){const file=`art/honor-${a.id}.svg`,svg=read('public/'+file);assert.ok(read('src/server.mjs').includes(`'/${file}': asset('${file}','image/svg+xml')`));assert.match(svg,/<svg xmlns="http:\/\/www.w3.org\/2000\/svg" viewBox="0 0 114 114">/);assert.doesNotMatch(svg,/<script|<foreignObject|onload=|href=/i);hashes.add(createHash('sha256').update(svg).digest('hex'));}assert.equal(hashes.size,j.achievements.length);assert.equal(j.achievements.length,13);}finally{db.close();}});
