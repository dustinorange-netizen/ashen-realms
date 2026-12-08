# Stage 09.8P — Early and mid-game economy balancing
December 8, 2026 · Build 0.9.5-map.62 · schema 46.

## Implementation
Early scaled hunt reward multiplier adds up to 80% XP and 65% gold, ramps between hero levels 6 and 20, holds through 30, tapers to zero by 60. Existing native encounters (target level equals base) and late scaled hunt rewards are preserved. Combat stats, tier multipliers, level curve, campaign rewards, potions, enhancement, gems, titles, Demon Trials and Tower unchanged. Camp recovery still restores up to 35% per service; quote is ceil(old full price * discount * actual amount / chunk), minimum 1 when nonzero. Discount factor 0.5 through level 20, linear increase to 1 at 60. Full resources cost zero and server rejects unnecessary recovery. No migration. All prices and bonuses provisional, subject to extended playtest.

## Matched-policy natural progression
Reused the exact 8O authenticated fresh-character simulator, seed 1931, same battle budgets, class-specific behavior and resource policies; no injected player levels, equipment, gold or wins. 12 characters, 1,050 fights, 1,026 wins and 24 defeats. Restore-heavy 445/450 wins, ending gold 14,594 (old 2,080), restoration 21,482 (old 31,367), levels 20–23 (old 15–18). Frugal 581/600 wins, ending gold 35,404 (old 23,089), restoration 6,052 (old 11,262), enhancement spending 39,864 (old 10,564), potion spending 12,068 (old 4,673), levels 29–34 (old 22–24). All six finished first world and won Frostveil encounters under frugal policy; five cleared Frostveil, Necromancer and Paladin won two Glacier encounters apiece. Ranger cleared four Frostveil fights. Same initial seeds and policies, but altered decisions and RNG consumption; not a controlled test isolating each intervention, not population win rates. Single UTC day; only first available normal hunt sampled; no optional advancement or stars; later campaign and affordability not established.

| Class | Old frugal level | New level | Old gold | New gold | New wins /100 |
|---|---:|---:|---:|---:|---:|
| assassin | 22 | 31 | 3495 | 6003 | 97 |
| warrior | 24 | 34 | 3037 | 4646 | 98 |
| mage | 22 | 31 | 3410 | 6391 | 97 |
| ranger | 22 | 29 | 2719 | 4926 | 89 |
| necromancer | 24 | 34 | 5365 | 6643 | 100 |
| paladin | 24 | 34 | 5063 | 6795 | 100 |

## Verification
37/37 focused combat and hunt tests and 2/2 new economy tests (1,500 hunt configurations, 7,000 nonzero recovery quotes plus zero checks). Full 124-file regression executed in three disjoint batches: 216/216, 163/164, 158/158, 537/538 initial passes. One historical static assertion referenced former local variable and pricing formula. Updated that test only, retained its other checks, reran entire four-test file 4/4. All 538 unique test cases passed across initial suite and corrected file retest; no fresh uninterrupted full-suite pass claimed. All 620 existing art assets and 46 migration files byte-identical against 8N archive. All five new Tower titles retained. No actual player saves touched. No install yet.

## Next
Extend natural progression through Glacier and later regions, including hunt difficulty variants, gear replacement and transfer affordability; then final release audit and save-safe Windows playtest installer. Gatekeeper alone unlocks Region 03. Demon Trials, equipment stars, class advancement and Tower remain optional. Preserve all prior backlog.
