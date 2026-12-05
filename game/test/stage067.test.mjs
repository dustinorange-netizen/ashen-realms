import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const read=name=>readFileSync(join(root,name),'utf8');
const app=read('public/app.js');
const css=read('public/style.css');

test('Stage 06.7 final articulated attempt is explicitly retired after browser review',()=>{
  const handoff=read('docs/CHAT_HANDOFF.md');
  assert.match(handoff,/Stage 06\.7 Final Articulated Rig Repair/);
  assert.match(handoff,/final failure of Option A/i);
  assert.ok(!app.includes('function makeAssassinRig'));
  assert.ok(!css.includes('.assassin-rig'));
});

test('Stage 06.8 maps every assassin combat state to a dedicated full-body pose asset',()=>{
  for(const token of [
    'idle:\'hero-assassin-idle.png\'',
    'attack:\'hero-assassin-attack.png\'',
    'hero-assassin-shadow-strike.png',
    'hero-assassin-combo.png',
    'hero-assassin-hurt.png',
    'hero-assassin-victory.png',
    'hero-assassin-defeat-sequence.png',
    'hero-assassin-run.png'
  ])assert.ok(app.includes(token),`${token} is mapped`);
  assert.ok(app.includes('hero-assassin-attack-victory.png'));
  assert.ok(app.includes('hero-assassin-shadow-victory.png'));
  assert.ok(app.includes('assassinStaticPoseFiles'));
});

test('Stage 06.8 is a visual-only patch with no schema or gameplay change',()=>{
  assert.match(read('docs/STAGE06_8.md'),/server-authoritative combat/i);
  assert.match(read('docs/STAGE06_8.md'),/schema remains 4/i);
  assert.match(read('docs/STAGE06_8_INSTALL.md'),/Do not run `?db:init`|Do not run.*db:init/i);
});
