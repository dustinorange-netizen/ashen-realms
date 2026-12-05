# Stage 08.7 — Universal premium equipment artwork

**Build:** Ashen Realms v0.8.7  
**Base:** v0.8.6 / database schema 10  
**Scope:** presentation-only; no database migration

## Integrated artwork

Added six locally hosted, transparent 512×512 WebP equipment illustrations:

- Weapon — rune-forged universal blade
- Helmet — reinforced Gilded Visor-style helm
- Armor — Wardenplate-style cuirass
- Boots — Ascendant Striders-style boots
- Ring — Shadow Band-style amethyst ring
- Necklace — Viper Pendant-style serpent pendant

The same slot illustration is used for every class. Class identity remains expressed through base stats, stat growth and combat abilities; equipment art is not class-locked and does not change based on class.

The six illustrations now appear in the left equipped-gear profile, Ashen Camp equipped slots, General Store cards, inventory and Camp Buyback. Existing Common, Uncommon, Rare, Epic, Legendary and Mythic rarity colors are carried into the image frames with matching glow treatment. The actual item rarity, stats, prices, sale quotes, buyback rules and server-authoritative equipment behavior are unchanged.

## Safety

- No gameplay formula, account, character, inventory or progression change.
- No database migration; schema remains 10.
- All six assets are served locally through the explicit server allowlist.
- Existing item data and saved characters are not included in the patch.

## Remaining premium-art work

- Briars and Bone environment
- Forgotten Barrow environment
- All ten Trial Tower creature illustrations

These remain pending and continue to use the existing labelled local placeholders until their individual premium assets are integrated.
