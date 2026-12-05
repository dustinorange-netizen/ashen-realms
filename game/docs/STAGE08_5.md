# Stage 08.5 — Accessories, equipment economy, rarity and Introduction art

**Build:** Ashen Realms v0.8.5  
**Base:** v0.8.4 / database schema 9  
**Database after normal startup:** schema 10  
**Status:** Candidate overlay; full test and local smoke verification required before release.

## Scope

- Add two real equipment slots: **Ring** and **Necklace**, in addition to Weapon, Helmet, Armor and Boots.
- Add one modest Common starter ring and one Common starter necklace to Ashen Camp.
- Add server-authoritative item selling and a Camp Buyback list. Selling an equipped item automatically unequips it and removes its stat bonuses. The item is held for repurchase at a deliberately high markup.
- Add rarity color styling for Common, Uncommon, Rare, Epic, Legendary and Mythic gear throughout the loadout, inventory and camp store.
- Show the original premium artwork for all five starter monsters in the Introduction cards.
- Correct the Trial Tower map marker to align with the tower illustration itself, including its clickable target.
- Record the future online roadmap: Players Online, rotating weekly World Boss, damage rankings, top-three Diamond rewards and a later Diamond-purchased Sidekick/Pet system.

## Equipment slots and starter accessories

The six active slots are Weapon, Helmet, Armor, Boots, Ring and Necklace. Wings and auras remain out of scope as equipment slots.

- Wayfarer’s Silver Ring — Common, 65 Gold, +1 Dexterity.
- Amber Focus Pendant — Common, 70 Gold, +1 Intelligence and +8 maximum Mana.

The accessory bonuses use the existing server-side stat calculations. The database trigger still requires each equipped item to belong to the same character and match its destination slot.

## Selling and Camp Buyback

- Each item receives a server-calculated sale quote based on slot, rarity and bonuses.
- Sale credits Gold once. Client-supplied prices are never accepted.
- Selling an equipped item removes its equipment link before deleting the inventory instance, then recalculates equipment bonuses and safely clamps current HP/MP to the new maxima.
- The item is copied to a character-owned Camp Buyback record with its original slot, rarity, source and bonuses.
- Repurchase costs substantially more than the sale proceeds. The item returns to the pack unequipped; the player must equip it again.
- Buy and sell/repurchase operations are idempotent through the existing request receipt table, ownership-checked and blocked during active combat.
- Buyback lists the most recent 20 sold items for that character. No item or currency is silently deleted on a failed request.

## Rarity palette

- Common — neutral gray.
- Uncommon — green.
- Rare — blue.
- Epic — purple.
- Legendary — orange/gold.
- Mythic — red.

The palette is presentation only; the server continues to own item rarity and stat bonuses.

## Introduction artwork and map correction

The original Forsaken Path remains five encounters, but each Introduction card now includes its original creature artwork: Ash Wolf, Mire Slime, Hollow Bandit, Thorn Stalker and Grave Warden. The Trial Tower marker is aligned to the tower illustration at the map's SVG coordinates (48% across, 21.4% down), rather than floating over the Briars & Bone route.

## Database migration 010

Migration `010_accessories_buyback.sql` rebuilds the slot-constrained `character_items` and `character_equipment` tables to permit Ring and Necklace, while preserving existing item IDs, equipment links and timestamps. It adds the `equipment_buyback` table. Existing character data, levels, XP, Gold, current HP/MP, accounts, sessions, encounter history and request receipts are preserved. Existing rarities remain unchanged; Mythic is added as a supported rarity for future drops.

Normal startup upgrades schema 9 → 10. Never run `db:init`, delete the SQLite database or replace `game/data/ashen-local.sqlite`.

## Future online features — explicitly not in v0.8.5

- A real Players Online counter requires a hosted shared service; a localhost instance cannot see other players.
- Weekly World Boss events require a common server-owned boss, trusted damage contribution accounting, scheduled rotation, rankings and atomic top-three Diamond reward settlement.
- Sidekick/Pet companions are a later feature that consumes earned Diamonds and assists in combat.
- No fake online count, local-only leaderboard, pretend Diamond reward or inactive pet button is added to this build. The architecture and anti-abuse requirements must be planned before the online milestone.

## Preservation and verification

- Overlay only; no user database, credentials, `.env`, secrets or `node_modules` included.
- Back up the entire `game/data/` folder with the server stopped.
- Run `npm.cmd test`; start only if the entire suite passes.
- Verify six slots, accessory stats, selling equipped gear, buyback markup/repurchase, rarity colors, original Introduction art and Tower marker alignment in Windows Chrome.
- Actual Windows Chrome acceptance and playtesting on Dusahri remain required.
