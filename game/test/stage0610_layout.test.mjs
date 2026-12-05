import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = name => readFileSync(join(root, name), 'utf8');
const app = read('public/app.js');
const css = read('public/style.css');

test('Ashen Camp HP and Mana restore actions share a two-column row', () => {
  assert.match(app, /const actions=node\('div',undefined,'camp-service-actions'\)/);
  assert.match(app, /actions\.append\(button\)/);
  assert.match(app, /if\(actions\.children\.length===1\)actions\.classList\.add\('single'\)/);
  assert.match(app, /service\.append\(copy,actions\)/);
  assert.match(css, /\.camp-service-actions\s*\{[^}]*display:grid[^}]*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/s);
  assert.match(css, /\.camp-service-actions button\s*\{[^}]*width:100%[^}]*min-width:0[^}]*white-space:normal/s);
  assert.match(css, /\.camp-service-actions\.single\s*\{\s*grid-template-columns:minmax\(0,1fr\)/);
});

test('Ashen Camp layout-only update preserves partial recovery independent of later release versions', () => {
  const combat = read('src/combat.mjs');
  assert.match(combat, /0\.35/);
  assert.match(read('docs/STAGE06_10.md'), /35% of maximum/i);
  assert.match(read('docs/STAGE06_10.md'), /No database migration/i);
});
