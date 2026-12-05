import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
test('Introduction uses the same premium primary image as combat for all five starter creatures, not the fallback',()=>{
 const app=read('public/app.js'),server=read('src/server.mjs');
 const route=app.slice(app.indexOf('function renderRoute('),app.indexOf('function renderCampServices('));
 assert.match(route,/const introArt=enemyCardArtPath\(n.enemyId\);/);
 assert.match(route,/image\(introArt,.*battleEnemyFallbacks\[n.enemyId\]\)/);
 assert.doesNotMatch(route,/const introArt=battleEnemyFallbacks/);
 for(const file of ['mob-ash-wolf-premium.webp','mob-mire-slime-premium.webp','mob-hollow-bandit-realistic.png','mob-thorn-stalker-realistic.png','mob-grave-warden-realistic.png']){
  assert.ok(app.includes(file));assert.ok(server.includes('/art/'+file));const bytes=readFileSync(new URL('../public/art/'+file,import.meta.url));assert.ok(bytes.length>10000);
  assert.ok(file.endsWith('.webp')?bytes.toString('ascii',8,12)==='WEBP':bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])));
 }
});
test('compact stat rows retain live server totals, explicit gear bonuses and detailed keyboard accessible explanations',()=>{
 const app=read('public/app.js'),css=read('public/style.css');
 assert.match(app,/const total=node\('dd',String\(value\)\)/);assert.match(app,/Equipment bonus included in total/);
 assert.match(app,/tip.append\(node\('small',breakdown,'stat-breakdown'\)\)/);assert.match(app,/explanation and gear breakdown/);
 assert.match(app,/statIcon\(statKeys\[i\]\)/);assert.match(css,/\.stats\{display:flex;flex-direction:column/);
 assert.match(app,/c.stats.maxHealth-\(base.maxHealth\?\?c.stats.maxHealth\)/);
 assert.match(app,/c.stats.maxMana-\(base.maxMana\?\?c.stats.maxMana\)/);
 assert.match(app,/profile.querySelector\('\.stats'\)\?\.replaceWith\(nextStats\)/);
});
test('duplicate right-side stat guide removed while six rarity levels remain',()=>{
 const app=read('public/app.js');assert.doesNotMatch(app,/guide.append\(node\('h4','STAT EXPLANATIONS'\)\)/);assert.match(app,/guide.append\(node\('h4','EQUIPMENT RARITY'\)\)/);
 for(const r of ['common','uncommon','rare','epic','legendary','mythic'])assert.match(app,new RegExp(`\\['${r}',`));
});
