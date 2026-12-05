import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = name => readFileSync(join(root, name), 'utf8');
const css = read('public/style.css');
const app = read('public/app.js');

test('Stage 06.6 articulated-rig history remains documented, but its joints are no longer active', () => {
  const history=read('docs/STAGE06_6.md');
  assert.match(history,/forearm-and-dagger layers/i);
  assert.match(history,/elbow pivots/i);
  assert.ok(!app.includes('assassinRigParts'));
  assert.ok(!css.includes('.rig-arm-left-forearm'));
  assert.ok(!css.includes('.rig-arm-right-forearm'));
});

test('Stage 06.8 keeps the assassin actor and nameplate fixed while full-body poses animate', () => {
  assert.ok(app.includes('function makeAssassinPose'));
  assert.ok(app.includes('pose.dataset.motion=motion'));
  assert.match(css,/\.battlefield\[data-beat\] \.battle-hero-assassin[\s\S]*?animation: none !important/);
  assert.match(css,/\.battlefield\[data-beat\] \.battle-hero-assassin[\s\S]*?transform: none !important/);
  assert.match(css,/\.battle-hero-assassin \.assassin-pose[\s\S]*?animation: none !important/);
  assert.match(css,/\.battle-hero-assassin \.battle-name[\s\S]*?transform: none !important/);
  assert.match(css,/battlefield\[data-ability="shadow"\] \.battle-hero-assassin \.assassin-pose/);
});

test('Stage 06.8 remains presentation-only and preserves schema version 4', () => {
  assert.match(read('docs/STAGE06_6.md'), /schema remains 4/);
  assert.match(read('docs/STAGE06_8.md'), /no database migration/i);
});
