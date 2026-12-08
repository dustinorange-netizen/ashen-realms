import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = path => readFileSync(join(root, path), 'utf8').replace(/\r\n/g, '\n');
const server = read('src/server.mjs');
const css = read('public/style.css');
const app = read('public/app.js');
const apngFrameCount = file => {
  const marker = file.indexOf(Buffer.from('acTL'));
  assert.ok(marker >= 0, 'APNG animation control chunk should exist');
  return file.readUInt32BE(marker + 4);
};

const visualAssets = [
  'hero-assassin-spritesheet.png','hero-assassin-portrait.webp',
  'hero-assassin-idle.png','hero-assassin-run.png','hero-assassin-attack.png',
  'hero-assassin-hurt.png','hero-assassin-idle-static.png',
  'hero-assassin-shadow-strike.png','hero-assassin-combo.png','hero-assassin-shadow-combo.png',
  'hero-assassin-attack-victory.png','hero-assassin-shadow-victory.png','hero-assassin-defeat-sequence.png',
  'hero-assassin-attack-static.png','hero-assassin-hurt-static.png','hero-assassin-run-static.png',
  'hero-assassin-victory.png','hero-assassin-defeat.png',
  'hero-warrior-cutout.svg','hero-mage-cutout.svg','hero-ranger-cutout.svg',
  'hero-assassin-cutout.svg','hero-necromancer-cutout.svg','hero-paladin-cutout.svg',
  'mob-ash-wolf-scene.svg','mob-ash-wolf-premium.webp','mob-mire-slime-cutout.svg','mob-hollow-bandit-cutout.svg',
  'mob-thorn-stalker-cutout.svg','mob-grave-warden-scene.svg'
];

test('Stage 06 artwork exists and every new asset is explicitly allowlisted', () => {
  for (const name of visualAssets) {
    const path = `public/art/${name}`;
    assert.ok(statSync(join(root, path)).size > 100, `${name} should not be empty`);
    assert.ok(server.includes(`'/art/${name}': asset('art/${name}'`), `${name} must be same-origin allowlisted`);
  }
  const png = readFileSync(join(root, 'public/art/hero-assassin-spritesheet.png'));
  assert.deepEqual([...png.subarray(0, 8)], [137,80,78,71,13,10,26,10]);
  for (const name of visualAssets.filter(x => x.endsWith('.svg'))) {
    assert.match(read(`public/art/${name}`), /<svg[\s>]/);
  }
  const wolf = readFileSync(join(root, 'public/art/mob-ash-wolf-premium.webp'));
  assert.equal(wolf.toString('ascii', 0, 4), 'RIFF');
  assert.equal(wolf.toString('ascii', 8, 12), 'WEBP');
});

test('Assassin uses full-body pose sequences instead of articulated body-part rigging', () => {
  assert.ok(app.includes('profileArtPath'), 'profile should use the premium assassin portrait');
  assert.ok(app.includes('hero-assassin-portrait.webp'), 'assassin portrait must replace the old placeholder');
  assert.ok(app.includes('function makeAssassinPose'), 'battle actor should render authored full-body poses');
  assert.ok(app.includes('assassinPoseFiles') && app.includes('assassinStaticPoseFiles'), 'each state has an APNG and reduced-motion still');
  assert.ok(app.includes('hero-assassin-shadow-strike.png'), 'Shadow Strike uses its own faster two-cut sequence');
  assert.ok(app.includes('hero-assassin-combo.png'), 'combined player/enemy turns use a strike-and-recoil sequence');
  assert.ok(app.includes('hero-assassin-defeat-sequence.png'), 'defeat has a composed full-body kneeling sequence');
  assert.ok(!app.includes('function makeAssassinRig'), 'the articulated renderer is retired');
  assert.ok(!app.includes('assassinRigParts'), 'no body-part assembly remains in the renderer');
  for (const name of ['idle','run','attack','hurt','shadow-strike','combo','shadow-combo','attack-victory','shadow-victory','defeat-sequence']) {
    const png = readFileSync(join(root, `public/art/hero-assassin-${name}.png`));
    assert.deepEqual([...png.subarray(0, 8)], [137,80,78,71,13,10,26,10]);
    assert.ok(png.includes(Buffer.from('acTL')), `${name} should be an APNG pose sequence`);
    const minimumFrames=name==='defeat-sequence'?3:4;
    assert.ok(apngFrameCount(png) >= minimumFrames, `${name} should contain multiple full-body poses`);
  }
  for (const name of ['idle-static','attack-static','hurt-static','run-static','victory','defeat']) {
    assert.ok(readFileSync(join(root, `public/art/hero-assassin-${name}.png`)).length > 1000, `${name} still pose exists`);
  }
  assert.match(css, /\.assassin-pose\s*\{/);
  assert.match(css, /battlefield\[data-beat\] \.battle-hero-assassin[\s\S]*?animation: none !important/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
});

test('combat renderer connects server events to class, enemy and outcome animation states', () => {
  for (const token of ['deriveBattleBeat','lastRenderedTurns','assassin-pose','makeAssassinPose','battleArtPath','victory-static']) {
    assert.ok(app.includes(token), `app.js should include ${token}`);
  }
  for (const token of ['hero-lunge','enemy-recoil-lunge','enemy-collapse','hero-fall','hero-run-out','slash-arc','ember-rise']) {
    assert.ok(css.includes(`@keyframes ${token}`), `style.css should define ${token}`);
  }
});

test('Stage 06.4 remains presentation-only with no new database migration', () => {
  const migrations = readdirSync(join(root, 'migrations')).filter(x => /^\d+_.*\.sql$/.test(x)).sort();
  assert.deepEqual(migrations.slice(0,4), ['001_foundation.sql','002_auth.sql','003_characters.sql','004_combat.sql']);
  assert.match(read('docs/STAGE06_1.md'), /schema remains 4/);
});


test('Stage 06.2 uses premium Ash Wolf artwork and event-specific CSS motion without gameplay changes', () => {
  assert.ok(app.includes("ash_wolf:'mob-ash-wolf-premium.webp'"), 'battlefield and enemy cards should use premium Ash Wolf art');
  assert.ok(app.includes("art.src='/art/mob-ash-wolf-scene.svg'"), 'retain the original SVG as a safe image-load fallback');
  assert.ok(app.includes("art.loading='eager';art.decoding='async'"), 'preload the active battlefield creature asset');
  for (const token of ['wolf-idle-art','wolf-ember-pulse','wolf-bite-art','wolf-hit-art','wolf-defeat-art']) {
    assert.ok(css.includes(`@keyframes ${token}`), `style.css should define ${token}`);
  }
  assert.match(css, /battle-enemy-ash_wolf[\s\S]*wolf-idle-art/);
  assert.match(read('docs/STAGE06_2.md'), /Schema remains version 4/);
  assert.match(read('docs/STAGE06_2_INSTALL.md'), /Do not run.*db:init/);
});


test('Stage 06.3 provides a longer, visible assassin attack sequence and class-specific combat choreography', () => {
  const attack = readFileSync(join(root, 'public/art/hero-assassin-attack.png'));
  assert.equal(apngFrameCount(attack), 16, 'assassin attack should contain 16 sequential poses');
  assert.ok(attack.length > 900_000, 'expanded attack sequence should not silently fall back to the old four-frame file');
  assert.ok(app.includes("enemyHitLine&&outgoingDamage?'combo'"), 'enemy counterattack should have a distinct combined hit-and-strike state');
  assert.ok(app.includes("addBattleEffect(battlefield,enemyAttackFx[e?.enemy.id]??'enemy-strike')"), 'incoming enemy attacks should render their own creature-specific impact effect');
  for (const token of ['assassin-shadow-slash','wolf-claw-art','wolf-counterattack-art','enemy-counter-step','claw-swipe','shadow-double-slash']) {
    assert.ok(css.includes(`@keyframes ${token}`), `style.css should define ${token}`);
  }
  assert.match(css, /battle-fx\.fx-claw::before/);
  assert.match(css, /battlefield\[data-ability="shadow"\]/);
});


test('Stage 06.4 replaces every starter mob placeholder with premium encounter artwork', () => {
  const premium = [
    'mob-ash-wolf-premium.webp','mob-mire-slime-premium.webp','mob-hollow-bandit-premium.webp',
    'mob-thorn-stalker-premium.webp'
  ];
  for (const name of premium) {
    const bytes = readFileSync(join(root,'public/art',name));
    assert.ok(bytes.length > 10000, `${name} should contain real artwork`);
    assert.equal(bytes.toString('ascii',0,4),'RIFF');
    assert.equal(bytes.toString('ascii',8,12),'WEBP');
    assert.ok(server.includes(`'/art/${name}': asset('art/${name}','image/webp')`),`${name} must be explicitly served`);
  }
  assert.ok(app.includes("ash_wolf:'mob-ash-wolf-premium.webp'"),'Ash Wolf keeps its approved premium art');
  assert.ok(app.includes("mire_slime:'mob-mire-slime-premium.webp'"),'Mire Slime keeps its approved premium art');
  assert.ok(app.includes("hollow_bandit:'/art/mob-hollow-bandit-premium.webp'"),'Hollow Bandit premium WebP remains available as a local fallback');
  assert.ok(app.includes("thorn_stalker:'/art/mob-thorn-stalker-premium.webp'"),'Thorn Stalker premium WebP remains available as a local fallback');
  assert.ok(app.includes("grave_warden:'mob-grave-warden-realistic.png'"),'Grave Warden must use the new full-body transparent art');
  assert.ok(server.includes("'/art/mob-grave-warden-realistic.png': asset('art/mob-grave-warden-realistic.png','image/png')"));
  assert.ok(app.includes('battleEnemyFallbacks'), 'retain safe local image fallbacks for each mob');
});

test('Stage 06.4 hides authenticated login UI and moves character creation into a modal', () => {
  const html = read('public/index.html');
  assert.match(css, /\[hidden\]\s*\{\s*display:\s*none\s*!important;/);
  assert.ok(app.includes('gateHeading.hidden=true;statusLine.hidden=true;form.hidden=true;'), 'authenticated view hides the gate and login form');
  assert.ok(html.includes('<dialog id="character-dialog"'), 'character creation is a separate modal');
  assert.ok(html.indexOf('</div>\n      </div>\n      <dialog id="character-dialog"') > 0, 'dialog sits outside the active character/game card');
  assert.ok(app.includes("$('new-character').addEventListener('click'"), 'character creation remains accessible from a dedicated control');
  assert.ok(app.includes("if(!data.characters.length&&!characterDialog.open)characterDialog.showModal()"), 'first character creation opens when the account has no characters');
});

test('XP and gold resources use separate accessible SVG icons in profiles and victory rewards', () => {
  assert.ok(app.includes('function resourceIcon(kind)'), 'resource icons are SVG elements');
  assert.ok(app.includes("resourcePill('xp'"), 'XP is shown with its own icon');
  assert.ok(app.includes("resourcePill('gold'"), 'Gold is shown with its own icon');
  assert.match(css,/\.resource-xp \.resource-icon/);
  assert.match(css,/\.resource-gold \.resource-icon/);
});


test('Stage 06.8 retires the articulated rig while preserving its source assets for rollback', () => {
  for (const part of ['head','torso','waist','cape','forearm-left','forearm-right','thigh-left','shin-left','thigh-right','shin-right']) {
    const name=`assassin-rig-${part}.png`;
    assert.ok(statSync(join(root,'public/art',name)).size>10000,`${name} remains preserved on disk`);
  }
  assert.ok(!app.includes('function makeAssassinRig'), 'no articulated rig renderer remains active');
  assert.ok(!app.includes('rig-weapon-trail'), 'no CSS-attached weapon trails remain on the old rig');
  assert.ok(!css.includes('.assassin-rig'), 'old rig choreography is removed from active CSS');
  assert.ok(app.includes('function makeAssassinPose'), 'pose-based full-body rendering replaces the rig');
  assert.match(css,/battlefield\[data-beat\] \.battle-hero-assassin[\s\S]*?transform: none !important/);
});

test('Stage 06.5 preserves the old APNG as a resilient fallback and does not add a migration', () => {
  for (const name of ['hero-assassin-idle.png','hero-assassin-run.png','hero-assassin-attack.png','hero-assassin-hurt.png','hero-assassin-idle-static.png']) {
    assert.ok(statSync(join(root,'public/art',name)).size > 1000,`${name} fallback remains available`);
  }
  const migrations = readdirSync(join(root,'migrations')).filter(x => /^\d+_.*\.sql$/.test(x)).sort();
  assert.deepEqual(migrations.slice(0,4),['001_foundation.sql','002_auth.sql','003_characters.sql','004_combat.sql']);
});
