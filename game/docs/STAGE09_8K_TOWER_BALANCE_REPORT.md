# Stage 09.8K — Upper Trial Tower balance
December 8, 2026 | Build 0.9.5-map.58 | Schema 46

## Changes
All floors 31–50 increased in health, attack and defense; floors 1–30 unchanged. Enemy levels, evasion, identifiers, descriptions, XP, gold, rewards, artwork and unlock logic unchanged. No mandatory class promotion, equipment stars or Demon Trials; main route and Region 03 discovery remain independent of optional content. Candidate values are provisional pending playtesting. Active encounters retain persisted enemy stats; new encounters use the catalog. No player saves accessed.

## Combat simulation
144 completed authenticated combat-handler fights (99 wins, 45 defeats), actual full SQLite schema, seed 1931; prepared characters and synthetic prior wins, no Tower gear above floor 30; late gear is the same six-item set as 8J. Actual star spending function debits seeded earned-shard records. No natural acquisition or affordability claim. Single seed per class and condition; no population win-rate claim. Floors 35/40 sampled at level95, not their intended earlier progression levels; intermediate floors not individually simulated. Fixed inherited action policy and two potion limit.

| Floor | Level | Enhancement | Equipment stars per item | Base wins | Advanced wins |
|---|---:|---:|---:|---:|---:|
| 30 | 55 | +5 | 0 | 6/6 | 6/6 |
| 31 | 55 | +5 | 0 | 2/6 | 6/6 |
| 35 | 95 | +8 | 0 | 6/6 | 6/6 |
| 40 | 95 | +8 | 0 | 6/6 | 6/6 |
| 45 | 95 | +8 | 0 | 3/6 | 6/6 |
| 45 | 95 | +8 | 2 | 4/6 | 6/6 |
| 45 | 95 | +8 | 5 | 6/6 | 6/6 |
| 50 | 95 | +8 | 0 | 0/6 | 2/6 |
| 50 | 95 | +8 | 2 | 0/6 | 3/6 |
| 50 | 95 | +8 | 5 | 3/6 | 4/6 |
| 50 | 100 | +10 | 0 | 0/6 | 3/6 |
| 50 | 100 | +10 | 5 | 3/6 | 6/6 |

## Findings
Floor 30 unchanged: 6/6 base and 6/6 advanced wins. Floor 31 now 2/6 base, 6/6 advanced at level55/+5/gem2/no equipment stars, compared with 6/6 each in 8J. Floor50 level95/+8 advanced wins improve from 2/6 without stars to 4/6 with five stars; at level100/+10/five stars all six advanced classes win, three base classes win. Retain candidate values. Broader seeds and natural equipment economy remain outstanding.

## Reproduction
Run inherited docs/STAGE09_8J_STAR_COMBAT_SAMPLE.mjs with the following POSIX environment variables (SEEDS=1 in all cases):

- EARLY=1 TARGETS='[[7,30],[7,31]]' PROFILES='[[55,5,2]]' STARS='[0]'
- TARGETS='[[7,35],[7,40]]' PROFILES='[[95,8,2]]' STARS='[0]'
- TARGETS='[[7,45],[7,50]]' PROFILES='[[95,8,2]]' STARS='[0,2,5]'
- TARGETS='[[7,50]]' PROFILES='[[100,10,2]]' STARS='[0,5]'

## Next
Natural campaign income/XP, equipment and enhancement transfer economics, star/enhancement transfer verification, final regression and Windows playtest. No installation yet.

## Verification
Exact 8I baseline: 809 archived runtime/art/test/migration files verified before editing. All 615 art files and 46 migrations byte-identical after editing. Initial suite detected stale map cache key following version bump; synchronized public/app.js and reran every test file. Final 528/528 (201+162+165), 120 files, zero failures or skips. Two added balance tests verify first 30 floors, upper metadata and equipment rewards hashes, and monotonic HP/attack/defense. Version and cache assertions updated only to current release. No actual saves included.
