# Stage 08.8 — Tower art, equipment protection and dashboard/map
Date: 2026-12-04
Base: v0.8.7, schema 10. Candidate: v0.8.8, schema 10.
- All ten Tower floor enemies have local, distinct transparent WebP cutouts, shared between cards and fights; SVG fallbacks retained. Seven atlas cutouts plus a winged Voidfang Stalker are lower resolution than the individually generated acolyte and hound. Hound background was cleaned from a generated checkerboard; review edges in game.
- Equipped items cannot be sold: server rejects with 409 item_equipped before any mutation; inventory Sell control is disabled and says Unequip to sell. Unequip explicitly, then sell; normal expensive buyback retained.
- Wider logged-in dashboard, compact header, right-side stat/rarity guides on wide screens, responsive fallback, improved Tower cards, corrected stale combat heading after leaving fights.
- Illustrated map adapted from approved generated concept, with sample status badges removed, real dynamic overlays, Tower click target, future-region marker, and next encounter preview. Original vector map retained as fallback with its own coordinates. This is a first visual pass, not pixel-identical to concept; some cleaned artwork areas may need refinement.
- No simulated online counts, World Boss, Diamonds or ranking; these remain future shared-server work.
- Still pending: two regional environment backgrounds, dedicated Tower environment, individual artwork for distinct gear items beyond shared slot images, full Windows browser acceptance and further visual refinement.
- No database migration or user database included. All six classes share equipment art; stats/abilities remain class-specific.
- Automated tests: 148 passed, 0 failed. Node syntax checks passed. No live Windows/Chrome visual acceptance yet.
