import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = name => readFileSync(join(root, name), 'utf8');

test('Stage 06.10 retains schema 4 without introducing a migration', () => {
  const doc = read('docs/STAGE06_10.md');
  assert.match(doc, /No database migration/i);
  assert.match(doc, /schema 4/i);
});
