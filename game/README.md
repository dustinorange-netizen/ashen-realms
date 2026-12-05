# Ashen Realms — v0.9.5-skills.1 (Stage 09.5e.1 passive skill-tree foundation)

Ashen Realms is an original browser RPG in local development, designed for desktop and mobile. The current build remains a **single-player local prototype** with server-authoritative combat, progression and equipment; it is not yet a public MMO.

## v0.8.7 changes

- Adds six premium transparent WebP equipment illustrations: weapon, helmet, armor, boots, ring and necklace.
- Uses the same slot artwork for every class; class differences remain in base stats, stat growth and combat abilities.
- Displays the artwork in the left equipped-gear profile, Ashen Camp loadout, General Store, inventory and Camp Buyback.
- Extends the existing Common, Uncommon, Rare, Epic, Legendary and Mythic rarity colors to matching image frames and glow.
- Presentation-only; no gameplay, economy or database changes.

## v0.8.6 changes

- Adds premium transparent WebP artwork for the eight remaining expanded-world creatures: Vinebound Horror, Thornback Mantis, Briarheart Colossus, Barrow Wraith, Crypt Scarab, Bonebound Archer, Sepulcher Knight and the Pale Castellan.
- The same creature art is used in both encounter cards and battle scenes through the shared art map.

## Existing game foundation

The Ashen Wilds contain five expanded regions with 25 unique encounters. The original five-fight Forsaken Path remains the Introduction. Repeatable Hunts is a separate five-contract board. The optional ten-floor Trial Tower Chapter I is playable after the first three expanded areas; it is bonus content, not the end of the campaign. The main world continues beyond the Ashen Wilds.

The game has six classes and six equipment slots. The General Store sells modest generic starter gear; stronger equipment is earned through adventure and Trial Tower rewards. Selling equipped gear removes its bonuses, credits Gold and stores the item in Camp Buyback at a substantial repurchase markup.

## Remaining premium artwork

The Briars and Bone and Forgotten Barrow environments and all ten Trial Tower creatures still use their labelled local placeholders. Players Online, the shared weekly World Boss, rankings, Diamonds and Sidekick/Pet rewards remain future hosted-multiplayer work; they are not live local features.

## Run locally on Windows PowerShell

From the repository's `game` directory:

```powershell
npm.cmd test
npm.cmd start
```

Open http://127.0.0.1:8787/. Stop the local server with Ctrl+C. Local data is stored under `data/` and is excluded from packages.

## Database and preservation

- Current database schema: **18**.
- Normal startup automatically applies additive migration 018 from schema 17 to schema 18.
- Back up the entire `game/data/` folder with the server stopped before installing this update.
- **Never run `npm.cmd run db:init` on an existing save. Do not delete or replace `game/data/ashen-local.sqlite`.**
- Never include local database files, credentials, `.env` files, secrets or `node_modules` in release packages.

See `docs/STAGE08_7.md`, `docs/STAGE08_7_INSTALL.md` and `docs/GAME_VISION.md` for implementation and roadmap details.


See docs/STAGE08_8.md for the latest v0.8.8 update.

## Current release — v0.9.5-skills.1

See `docs/STAGE09_5E1_INSTALL.txt` and `docs/CHAT_HANDOFF.md` for current features, progression rules, QA and transfer notes. Earlier sections describe historical releases.
