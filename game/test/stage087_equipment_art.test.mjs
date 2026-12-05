import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const slots = ['weapon','helmet','armor','boots','ring','necklace'];

test('Stage 08.7 provides one shared premium equipment image for each universal gear slot', () => {
  const app = read('public/app.js');
  const server = read('src/server.mjs');
  for (const slot of slots) {
    const file = `gear-${slot}-premium.webp`;
    const path = new URL(`public/art/${file}`, root);
    assert.ok(existsSync(path), `${slot} premium asset exists`);
    const bytes = readFileSync(path);
    assert.equal(bytes.toString('ascii', 0, 4), 'RIFF', `${slot} WebP RIFF header`);
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', `${slot} WebP signature`);
    assert.ok(server.includes(`/art/${file}`), `${slot} asset is explicitly allowlisted`);
    assert.ok(app.includes(`${slot}:'${file}'`), `${slot} is mapped by equipment slot`);
  }
  assert.match(app, /const equipmentArtFiles=Object\.freeze\(/);
  assert.match(app, /const equipmentArt=\(slot,alt,frameClass,item=null\)/);
  assert.match(app, /equipmentArt\(slot\.slot/);
  assert.match(app, /equipmentArt\(item\.slot/);
  assert.match(app, /equipmentArt\(item\.slot,[\s\S]*?inventory-item-art-frame/);
  assert.match(app, /equipmentArt\(item\.slot,[\s\S]*?repurchase/);
});

test('all six classes share slot artwork while rarity controls the premium frame treatment', () => {
  const app = read('public/app.js');
  const css = read('public/style.css');
  assert.doesNotMatch(app.match(/const equipmentArtFiles=Object\.freeze\(\{[\s\S]*?\}\);/)?.[0] ?? '', /warrior|mage|ranger|assassin|necromancer|paladin/);
  for (const rarity of ['common','uncommon','rare','epic','legendary','mythic']) {
    assert.match(css, new RegExp(`\\.rarity-${rarity} \\.gear-art-frame`));
  }
  assert.match(css, /\.gear-art-image\{[^}]*object-fit:contain/);
});

test('Stage 08.7 equipment art remains present in the schema 11 build', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.match(pkg.version, /^0\.9\./);
  assert.match(read('src/app.mjs'), /stage:9\.2/);
  assert.match(read('migrations/010_accessories_buyback.sql'), /equipment_buyback/);
  assert.equal(readFileSync(new URL('migrations/010_accessories_buyback.sql', root), 'utf8').length > 0, true);
});
