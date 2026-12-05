import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = path => readFileSync(join(root, path), 'utf8');
const app = read('public/app.js');
const css = read('public/style.css');
const server = read('src/server.mjs');

test('Stage 06.12 creature selection cards use the same full-body art as the battlefield', () => {
  assert.ok(app.includes("hollow_bandit:'mob-hollow-bandit-realistic.png'"), 'Hollow Bandit card must use its full-body cutout');
  assert.ok(app.includes("thorn_stalker:'mob-thorn-stalker-realistic.png'"), 'Thorn Stalker card must use its full-body cutout');
  assert.ok(app.includes("const enemyCardArtPath=id=>`/art/${battleEnemyFiles[id]}`;"), 'selection cards must resolve through the dedicated card-art map');
  assert.ok(app.includes("hollow_bandit:'/art/mob-hollow-bandit-premium.webp'"), 'retain the local legacy image as a load fallback');
  assert.ok(app.includes("thorn_stalker:'/art/mob-thorn-stalker-premium.webp'"), 'retain the local legacy image as a load fallback');
  for (const name of ['mob-hollow-bandit-realistic.png','mob-thorn-stalker-realistic.png']) {
    assert.ok(statSync(join(root,'public/art',name)).size > 500_000, `${name} must exist`);
    assert.ok(server.includes(`'/art/${name}': asset('art/${name}','image/png')`), `${name} must be served as PNG`);
  }
  assert.match(css, /\.enemy-card img\.enemy-card-art\s*\{[^}]*object-fit:\s*contain/s);
  assert.match(css, /\.enemy-card img\.enemy-card-art\s*\{[^}]*object-position:\s*center bottom/s);
});

test('Stage 06.12 keeps all five selection cards mapped and preserves schema 4', () => {
  for (const id of ['ash_wolf','mire_slime','hollow_bandit','thorn_stalker','grave_warden']) {
    assert.ok(app.includes(`${id}:`), `${id} must remain in the enemy art configuration`);
  }
  const migrations = readdirSync(join(root,'migrations')).filter(x => /^\d+_.*\.sql$/.test(x)).sort();
  assert.deepEqual(migrations.slice(0,4),['001_foundation.sql','002_auth.sql','003_characters.sql','004_combat.sql']);
  assert.match(read('docs/STAGE06_12.md'),/0\.6\.12/);
  assert.match(read('public/index.html'),new RegExp(`LOCAL BUILD ${JSON.parse(read("package.json")).version.replaceAll(".","\\.")}`));
  assert.match(read('docs/CHAT_HANDOFF.md'),/Stage 06\.12/);
});
