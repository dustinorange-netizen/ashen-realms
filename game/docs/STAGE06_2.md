# Stage 06.2 — Ash Wolf Premium Creature Pass

Version: 0.6.2

Stage 06.2 replaces the first-pass Ash Wolf battlefield and selection-card artwork with a premium transparent creature illustration. The existing encounter, character, enemy stats, rewards and combat rules are unchanged.

## Visual changes

- New locally hosted high-detail Ash Wolf artwork: charcoal fur, ember-lit fissures, glowing eyes, volcanic spines and a more imposing silhouette.
- The same premium creature asset is used in the active battlefield and enemy selection card.
- Layered CSS motion adds breathing, ember-pulse lighting, attack lunge emphasis, hit reaction and defeat fade/collapse choreography.
- The original SVG Ash Wolf scene remains available as a local fallback.
- Responsive sizing and the existing reduced-motion override are retained.

## Scope and safety

- Presentation-only patch. No gameplay calculations, API contracts, authentication, account ownership, character progression, XP/gold or inventory data are changed.
- No database migration. Schema remains version 4. Do not run `db:init`.
- Existing local SQLite database is not included, read, copied, reset or replaced by this patch.
- New WebP artwork is served only through the explicit same-origin asset allowlist. No external image hosts or runtime dependencies.
- Dusahri's approved portrait and APNG animation assets are preserved unchanged.

## Animation scope

This pass uses CSS choreography over the premium transparent artwork: idle breathing and ember glow, attack emphasis, hit reaction and defeat fade. It is not a frame-by-frame or skeletal wolf rig. Dedicated multi-frame creature animation and bespoke animations for the other mobs and bosses remain future visual passes.
