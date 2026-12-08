import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = path => readFileSync(join(root, path), 'utf8');
const app = read('public/app.js');
const server = read('src/server.mjs');
const css = read('public/style.css');

test('Stage 06.11 integrates the full-body transparent Hollow Bandit asset', () => {
  const path = join(root, 'public/art/mob-hollow-bandit-realistic.png');
  assert.ok(statSync(path).size > 500_000, 'full-body Bandit art should be a substantial image asset');
  const png = readFileSync(path);
  assert.deepEqual([...png.subarray(0, 8)], [137,80,78,71,13,10,26,10], 'asset must be a PNG');
  assert.equal(png[25], 6, 'asset must retain RGBA transparency');
  assert.ok(server.includes("'/art/mob-hollow-bandit-realistic.png': asset('art/mob-hollow-bandit-realistic.png','image/png')"), 'server must explicitly allowlist the PNG');
  assert.ok(app.includes("hollow_bandit:'mob-hollow-bandit-realistic.png'"), 'battlefield must use the full-body cutout');
  assert.ok(app.includes("const enemyCardArtPath=id=>`/art/${battleEnemyFiles[id]}`;"), 'selection cards should use the dedicated premium creature art map');
  assert.ok(app.includes("hollow_bandit:'/art/mob-hollow-bandit-premium.webp'"), 'retain a local fallback if the full-body PNG fails to load');
  assert.match(css, /\.battle-enemy-hollow_bandit \.battle-sprite\.actor-art[\s\S]*?height: 360px/);
  assert.match(css, /@media \(max-width: 760px\)[\s\S]*?\.battle-enemy-hollow_bandit \.battle-sprite\.actor-art[\s\S]*?height: 285px/);
});

test('Stage 06.11 integrates the full-body transparent Thorn Stalker battlefield asset', () => {
  const path = join(root, 'public/art/mob-thorn-stalker-realistic.png');
  assert.ok(statSync(path).size > 500_000, 'full-body Thorn Stalker art should be a substantial image asset');
  const png = readFileSync(path);
  assert.deepEqual([...png.subarray(0, 8)], [137,80,78,71,13,10,26,10], 'asset must be a PNG');
  assert.equal(png[25], 6, 'asset must retain RGBA transparency');
  assert.ok(server.includes("'/art/mob-thorn-stalker-realistic.png': asset('art/mob-thorn-stalker-realistic.png','image/png')"), 'server must explicitly allowlist the PNG');
  assert.ok(app.includes("thorn_stalker:'mob-thorn-stalker-realistic.png'"), 'battlefield must use the full-body cutout');
  assert.ok(app.includes("thorn_stalker:'/art/mob-thorn-stalker-premium.webp'"), 'retain a local fallback if the full-body PNG fails to load');
  assert.match(css, /\.battle-enemy-thorn_stalker \.battle-sprite\.actor-art[\s\S]*?height:305px/);
  assert.match(css, /\.battle-enemy-thorn_stalker \.battle-sprite\.actor-art\[data-motion=\"attack\"\]/);
});

test('Stage 06.11 presentation assets and original schema prefix remain intact', () => {
  const migrations = readdirSync(join(root, 'migrations')).filter(x => /^\d+_.*\.sql$/.test(x)).sort();
  assert.deepEqual(migrations.slice(0,4), ['001_foundation.sql','002_auth.sql','003_characters.sql','004_combat.sql']);
  assert.ok(!server.includes("'/art/mob-hollow-bandit-realistic.png': asset('art/mob-hollow-bandit-realistic.png','image/svg+xml"), 'serve the Bandit PNG with its correct MIME type');
  assert.ok(!server.includes("'/art/mob-thorn-stalker-realistic.png': asset('art/mob-thorn-stalker-realistic.png','image/svg+xml"), 'serve the Thorn Stalker PNG with its correct MIME type');
  assert.match(read('docs/CHAT_HANDOFF.md'), /Hollow Bandit.*full-body/i);
});
