# Stage 09.8N — Enhancement affordability and transfer verification
December 8, 2026 · Build 0.9.5-map.61 · schema 46

## Scope
Exact 09.8M source baseline: all 817 archived src/test/public/migration files matched the working source; original ZIP CRC passed. User reiterated request for Tower titles; five previously added titles at floors 30/35/40/45/50 are retained, not duplicated. Progressed to affordability per current roadmap.

## Pricing
Ranks 1–3 retain the original multiplier. For target ranks 4–15, apply `2.96 + 0.30 * (oldMultiplier - 2.96)` to rarity base and round to nearest gold. This compresses price growth above +3 without decreasing individual prices as rank rises or removing rarity distinctions. No changes to success probabilities, bonus increments, max rank, sale or buyback quotes, combat, XP, shards, gemstone mechanics or migration schema. Transfer quotes recalculate using the same expected cost basis and retain the existing rank fee. No retroactive refund, saved rank mutation or alteration to prior receipts. Balance values are provisional developer choices.

| Rank | Previous expected gold, six Legendary items | Updated |
|---|---:|---:|
| +3 | 11,871 | 11,871 |
| +5 | 36,118 | 28,801 |
| +8 | 120,231 | 71,150 |
| +10 | 236,453 | 120,604 |
| +15 | 1,742,378 | 673,419 |

Expectation is sum of per-attempt prices divided by probability of success, times six. This excludes transfers, potions, quests, prior equipment investment and all other expenses. No natural successful journey or affordability guarantee. Example Epic +6 to Legendary +0 transfer quote: 2,887 → 2,215. The historical exact-price HTTP test was updated for this intentional balance change, not removed.

## Verification
- 36/36 targeted tests, including original real HTTP star/buyback and transfer tests.
- New tests: 90 price/rarity configurations, starter preservation, strict rank monotonicity, all success probabilities, expected set costs; actual authenticated transfer with paid stars on both items, ranked gems, equipped source, source gem return, target gem retention, same shard ledger, duplicate receipt and exact gold debit. Synthetic character and victory data; no actual player saves accessed.
- Final `node --test --test-concurrency=4`: 536/536 pass, 0 fail/cancelled/skipped, 27.3s. Version/cache assertions updated to map.61. All 620 prior art files and 46 SQL migrations preserved byte-for-byte. No schema changes.
- No Windows playtest, no natural campaign acquisition simulation, no newly measured combat win rates. No install yet; this is a private source checkpoint, not an installer.

## Next
Natural progression and class-specific hunt difficulty testing with realistic earned equipment and expenses; check campaign route without optional class advancement, Demon Trials, stars or Tower completion. Then final release audit, Windows playtest package and save-safe installer. Preserve all feedback and earlier backlog.
