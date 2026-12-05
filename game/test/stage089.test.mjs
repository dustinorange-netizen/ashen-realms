import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
test('Briars and Bone art is a local WebP used by area board and battle, with SVG fallback retained',()=>{
 const name='area-briars_and_bone-premium.webp';const bytes=readFileSync(new URL('../public/art/'+name,import.meta.url));
 assert.equal(bytes.toString('ascii',8,12),'WEBP');assert.ok(bytes.length>20000);
 assert.ok(read('src/server.mjs').includes(`/art/${name}`));
 assert.match(read('public/style.css'),/data-area-id="briars_and_bone"[^}]*area-briars_and_bone-premium.webp/);
 assert.match(read('public/app.js'),/area-\$\{area.id\}-premium.webp[\s\S]*area-\$\{area.id\}-placeholder.svg/);
 assert.ok(read('src/server.mjs').includes('/art/area-briars_and_bone-placeholder.svg'));
});
test('primary realm navigation is real, locks during combat and clearly disables unreleased features',()=>{
 const app=read('public/app.js');assert.match(app,/realm-primary-nav/);assert.match(app,/worldMapModes.set\(c.id,'tower'\);show\('world'\)/);
 assert.match(app,/towerButton.disabled=!!navigationBlocked\|\|!prologueComplete/);
 assert.match(app,/futureButton\('World Boss'\),futureButton\('Rankings'\)/);assert.match(app,/b.disabled=true;b.title='Planned shared-server feature/);
 assert.match(app,/view.append\(adventure.primary,heading\)/);
});
test('sidebar equipment has full-width readable labels, responsive cards and retained unequip action',()=>{
 const css=read('public/style.css'),app=read('public/app.js');assert.match(css,/sidebar-equipment-slot\{display:flex;flex-direction:column/);assert.match(css,/sidebar-equipment-slot strong\{font:700 .76rem/);assert.match(app,/makeButton\('Unequip'/);assert.match(css,/sidebar-equipment-slot .tiny-gear-button\{margin-top:auto;width:100%/);
});
