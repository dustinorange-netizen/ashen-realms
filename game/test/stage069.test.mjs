import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const read=name=>readFileSync(join(root,name),'utf8');
const app=read('public/app.js');
const css=read('public/style.css');
const server=read('src/server.mjs');

test('Assassin returns to the new guard after active actions; keyframe sequences finish on guard',()=>{
  assert.match(app,/function returnAssassinToIdle\(/);
  assert.match(app,/pose\.src=idleAsset/);
  assert.match(app,/const keyframed=pose\.dataset\.keyframes==='true'/);
  assert.match(app,/const idleAsset='\/art\/hero-assassin-premium-guard\.png'/);
  assert.match(app,/motion==='combo'.*1530:1790/);
  assert.match(app,/motion==='ability'.*1045:1110/);
  assert.ok(app.includes("motion==='attack'?1110:580"));
  assert.match(app,/hero-assassin-idle-static\.png/);
  assert.match(app,/status!=='active'/);
});

test('Grave Warden uses the new realistic full-body battlefield asset',()=>{
  const file='public/art/mob-grave-warden-realistic.png';
  assert.ok(statSync(join(root,file)).size>1000000,'realistic Warden cutout is present');
  assert.ok(server.includes('/art/mob-grave-warden-realistic.png'),'Warden art is allowlisted');
  assert.match(app,/grave_warden:'mob-grave-warden-realistic\.png'/);
});

test('every enemy has an individual attack animation and impact effect',()=>{
  for(const id of ['ash_wolf','mire_slime','hollow_bandit','thorn_stalker','grave_warden']){
    assert.ok(app.includes(`${id}:`),`${id} has an enemy mapping`);
    assert.ok(css.includes(`.battle-enemy-${id} .battle-sprite.actor-art[data-motion="attack"]`),`${id} has a unique attack state`);
  }
  for(const fx of ['acid','steel','thorn','rune'])assert.ok(css.includes(`.battle-fx.fx-${fx}`),`${fx} has a distinct hit effect`);
  assert.match(css,/data-beat="enemy-attack"\] \.battle-enemy[\s\S]*?animation:none !important/);
});

test('Ashen Camp recovery is partial, proportional, server-authoritative and blocked during combat',()=>{
  const combat=read('src/combat.mjs');
  assert.match(combat,/function restorationOptions/);
  assert.match(combat,/Math\.ceil\(max\.health\*0\.35\)/);
  assert.match(combat,/Math\.ceil\(max\.mana\*0\.35\)/);
  assert.match(combat,/40\+hero\*12/);
  assert.match(combat,/35\+hero\*10/);
  assert.match(combat,/fullPrice\*discount\*Math\.min\(1,amount\/chunk\)/);
  assert.match(combat,/path==='\/api\/combat\/restore'/);
  assert.match(combat,/gold=gold-\?/);
  assert.match(combat,/readActive\.get\(character\.id\)/);
  assert.match(combat,/insufficient_gold/);
  assert.match(app,/Restore \$\{label\}/);
  assert.match(app,/Recovery is partial/);
  assert.match(app,/Emergency Recovery/);
  assert.match(server,/mob-grave-warden-realistic\.png/);
  assert.match(server,/\/api\/combat\/restore/);
  assert.match(read('docs/STAGE06_10.md'),/No database migration/i);
});
