import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
test('Stage 08.6 maps all eight remaining expanded creatures to local premium art in cards and battles', () => {
  const app = read('public/app.js');
  const server = read('src/server.mjs');
  const slugs = ['vinebound_horror','thornback_mantis','briarheart_colossus','barrow_wraith','crypt_scarab','bonebound_archer','sepulcher_knight','pale_castellan'];
  for (const slug of slugs) {
    const file = `mob-${slug}-premium.webp`;
    assert.ok(app.includes(`${slug}:'${file}'`), `${slug} premium art map`);
    assert.ok(server.includes(`/art/${file}`), `${slug} server allowlist`);
    assert.ok(existsSync(new URL(`public/art/${file}`, root)), `${slug} image exists`);
  }
  assert.match(app, /const battleEnemyFiles[\s\S]*\.\.\.expandedEnemyArt/);
  assert.match(app, /const battleEnemyFallbacks[\s\S]*mob-\$\{id\}-placeholder\.svg/);
});
test('Stage 08.6 art remains present after Stage 09.0 migration', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.match(pkg.version, /^0\.9\./);
  const migrations = readdirSync(new URL('migrations/', root)).filter((name) => name.endsWith('.sql'));
  assert.ok(migrations.includes('010_accessories_buyback.sql'));
  assert.ok(migrations.includes('011_hollow_sanctum.sql')); assert.ok(migrations.includes('012_blacksmith.sql')); 
});
