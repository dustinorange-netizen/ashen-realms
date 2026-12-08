import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { handle } from '../src/app.mjs';
import { openDatabase } from '../src/db.mjs';
const origin = 'http://127.0.0.1:8787';
const env = {origin, health:()=>true, assets:{'/':{body:'preview',type:'text/html'}}};
const req = (path, options={}) => new Request(origin+path, options);
const call = (path, options, overrides={}) => handle(req(path,options),{...env,...overrides});
test('health is minimal and read-only',async()=>{const r=await call('/api/health');assert.equal(r.status,200);assert.deepEqual(await r.json(),{status:'ok',stage:9.2,database:'ready'});});
test('database unavailable fails closed',async()=>{assert.equal((await call('/api/health',{}, {health:()=>false})).status,503);});
test('database errors do not expose internals',async()=>{const r=await call('/api/health',{}, {health:()=>{throw new Error('private-secret');}});assert.equal(r.status,503);assert.ok(!(await r.text()).includes('private-secret'));});
test('all mutation methods refused',async()=>{for(const method of ['POST','PUT','PATCH','DELETE','OPTIONS','HEAD'])assert.equal((await call('/api/health',{method})).status,405);});
test('unimplemented economy and player routes not exposed',async()=>{for(const path of ['/api/gold','/api/inventory','/api/admin','/api/accounts'])assert.equal((await call(path)).status,404);});
test('foreign browser origin denied',async()=>{assert.equal((await call('/api/health',{headers:{origin:'https://example.invalid'}})).status,403);});
test('unexpected request origin denied',async()=>{assert.equal((await handle(new Request('http://example.invalid/api/health'),env)).status,403);});
test('no permissive CORS or caching; security headers',async()=>{const r=await call('/');assert.equal(r.headers.get('access-control-allow-origin'),null);assert.equal(r.headers.get('cache-control'),'no-store');assert.equal(r.headers.get('x-content-type-options'),'nosniff');assert.match(r.headers.get('content-security-policy'),/frame-ancestors 'none'/);});
test('private files and traversal do not resolve',async()=>{for(const path of ['/src/db.mjs','/.git/config','/.env','/data/ashen-local.sqlite','/migrations/001_foundation.sql','/../package.json','/%2e%2e/package.json','/constructor','/__proto__'])assert.equal((await call(path)).status,404);});
function fixture(fn){const db=openDatabase(':memory:');try{db.prepare('INSERT INTO accounts(id) VALUES (?)').run('a');db.prepare('INSERT INTO characters(id, account_id, name) VALUES (?,?,?)').run('c','a','Hero');fn(db);}finally{db.close();}}
test('database foreign keys reject orphan characters',()=>fixture(db=>assert.throws(()=>db.prepare('INSERT INTO characters(id,account_id,name) VALUES (?,?,?)').run('bad','missing','Other'))));
test('database rejects negative economy values and invalid levels',()=>fixture(db=>{for(const sql of ['UPDATE characters SET gold=-1','UPDATE characters SET xp=-1','UPDATE characters SET level=0','UPDATE characters SET level=101','UPDATE characters SET gold=0.5'])assert.throws(()=>db.exec(sql));}));
test('database rejects duplicate IDs and case-insensitive names',()=>fixture(db=>{assert.throws(()=>db.prepare('INSERT INTO characters(id,account_id,name) VALUES (?,?,?)').run('c','a','Other'));assert.throws(()=>db.prepare('INSERT INTO characters(id,account_id,name) VALUES (?,?,?)').run('d','a','hERO'));}));
test('parameterized SQL treats hostile text as data',()=>fixture(db=>{const attack="x'); DROP TABLE accounts;--";db.prepare('INSERT INTO accounts(id) VALUES (?)').run(attack);assert.equal(db.prepare('SELECT id FROM accounts WHERE id=?').get(attack).id,attack);assert.equal(db.prepare('SELECT count(*) AS n FROM accounts').get().n,2);}));
test('local database persists and migrations are idempotent',()=>{const dir=mkdtempSync(join(tmpdir(),'ashen-test-'));const path=join(dir,'test.sqlite');try{let db=openDatabase(path);db.prepare('INSERT INTO accounts(id) VALUES (?)').run('saved');db.close();db=openDatabase(path);assert.equal(db.prepare('SELECT id FROM accounts').get().id,'saved');assert.equal(db.prepare('SELECT count(*) AS n FROM schema_migrations').get().n,46);db.close();}finally{rmSync(dir,{recursive:true,force:true});}});

test('same-origin visual artwork is served as SVG without opening private paths',async()=>{
  const artwork='<svg xmlns="http://www.w3.org/2000/svg"></svg>';
  const r=await call('/art/ashen-wilds.svg',{}, {assets:{'/art/ashen-wilds.svg':{body:artwork,type:'image/svg+xml; charset=utf-8'}}});
  assert.equal(r.status,200);
  assert.match(r.headers.get('content-type'),/image\/svg\+xml/);
  assert.equal(await r.text(),artwork);
  assert.equal((await call('/art/../../data/ashen-local.sqlite')).status,404);
});


test('same-origin WebP environment artwork is served without exposing private paths',async()=>{
  const artwork=new Uint8Array([82,73,70,70,4,0,0,0,87,69,66,80]);
  const r=await call('/art/ashen-wilds-environment.webp',{}, {assets:{'/art/ashen-wilds-environment.webp':{body:artwork,type:'image/webp'}}});
  assert.equal(r.status,200);
  assert.match(r.headers.get('content-type'),/image\/webp/);
  assert.deepEqual(new Uint8Array(await r.arrayBuffer()),artwork);
  assert.equal((await call('/art/../../data/ashen-local.sqlite')).status,404);
});
