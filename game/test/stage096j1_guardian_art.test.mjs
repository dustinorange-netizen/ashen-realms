import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
test('Guardian battle renderer resolves premium WebP and keeps original fallback; quest portrait matches new actor',()=>{
 const app=read('public/app.js').toString();
 const start=app.indexOf('const battleEnemyFiles =');const end=app.indexOf('const enemyAttackFx',start);assert.ok(start>=0&&end>start);
 const routes=runInNewContext(app.slice(start,end)+'\n;({battleArtPath,enemyCardArtPath,battleEnemyFallbacks})',{expandedEnemyArt:{},towerEnemyArt:{},expandedEnemyIds:[],towerEnemyIds:[],sanctumEnemyIds:[],spireEnemyIds:[],bastionEnemyIds:[],emberThroneEnemyIds:[],astralCitadelEnemyIds:[],eternalSummitEnemyIds:[],battleHeroFiles:{}});
 assert.equal(routes.battleArtPath('enemy','ascension_guardian'),'/art/mob-ascension_guardian-premium.webp');assert.equal(routes.enemyCardArtPath('ascension_guardian'),'/art/mob-ascension_guardian-premium.webp');assert.equal(routes.battleEnemyFallbacks.ascension_guardian,'/art/mob-ascension_guardian-placeholder.svg');
 assert.ok(app.includes("'/art/mob-ascension_guardian-portrait-v2.webp','Ascension Guardian portrait','ascension-guardian-preview','/art/mob-ascension_guardian-portrait.webp'"));
 for(const name of ['mob-ascension_guardian-premium.webp','mob-ascension_guardian-portrait-v2.webp']){const bytes=read('public/art/'+name);assert.equal(bytes.subarray(0,4).toString(),'RIFF');assert.equal(bytes.subarray(8,12).toString(),'WEBP');}
 const sprite=read('public/art/mob-ascension_guardian-premium.webp');assert.equal(sprite.subarray(12,16).toString(),'VP8X');assert.ok(sprite[20]&0x10,'alpha flag required');
});
