# Stage 08.6 — Expanded creature premium artwork

**Build:** Ashen Realms v0.8.6  
**Base:** v0.8.5 / database schema 10  
**Scope:** presentation-only; no database migration

## Integrated artwork

The eight remaining expanded-world creature placeholders now use locally hosted, transparent WebP cutouts in both their region encounter cards and battle scenes:

- Vinebound Horror
- Thornback Mantis
- Briarheart Colossus
- Barrow Wraith
- Crypt Scarab
- Bonebound Archer
- Sepulcher Knight
- The Pale Castellan

The previous local SVG placeholders remain available as resilient image fallbacks. Existing premium art for the other 17 expanded-world creatures and the five Introduction creatures is unchanged.

## Not included in this stage

- The two remaining premium environments: Briars and Bone, and Forgotten Barrow.
- Premium artwork for all ten Trial Tower creatures.
- Any online multiplayer features. Players Online, the weekly shared World Boss, damage rankings, Diamonds and Sidekick/Pet rewards remain hosted-multiplayer roadmap work, not local-build features.

## Safety

- No database schema change or migration.
- No account, character, inventory, equipment, encounter or progression data is included.
- Existing placeholder SVGs remain in place as fallbacks.
- All new WebP assets are served by the local server allowlist; no external image hosts or runtime dependencies are added.
