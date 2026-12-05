# Stage 06.10 — Enemy Art & Ashen Camp Recovery Balance

## Scope
- Preserve the Stage 06.9 pose-based Assassin attack/recovery/idle sequence.
- Replace the Grave Warden's portrait/boxed battlefield rendering with a full-body realistic transparent PNG cutout.
- Keep the other existing enemy scene assets and enemy-specific attack effects unchanged in this patch.
- Replace the overly generous full HP/MP refill with separate, partial Ashen Camp services.

## Ashen Camp recovery
- Health service restores up to 35% of maximum health, capped at missing health.
- Mana service restores up to 35% of maximum mana, capped at missing mana.
- Health cost: `40 + (character level × 12)` Gold.
- Mana cost: `35 + (character level × 10)` Gold.
- Services are separate purchases; there is no full-refill option.
- Recovery is available only outside an active encounter.
- Server computes the amount and cost; client values are display-only.
- Insufficient Gold, full resource, active encounter, invalid resource, and replayed request handling remain server-authoritative/idempotent.
- No database migration; existing schema 4 Gold/health/mana fields are reused.

## Validation
- Updated focused Stage 06.10 assertions and combat integration tests.
- `node --check` validation is required for changed JS modules.
- Full integration suite depends on the foundation SQL migration files. The Stage 06.6 source archive currently available in the Library omits `migrations/001_foundation.sql` through `004_combat.sql`, so a full local suite cannot be truthfully marked passed from this archive alone.

## Known remaining art work
- Hollow Bandit and Thorn Stalker cards still need a unified realistic-art pass.
- Grave Warden now has full-body art in the battle renderer and creature card.
