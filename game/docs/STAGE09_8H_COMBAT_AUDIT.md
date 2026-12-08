# Stage 09.8H — Initial combat and economy audit

Baseline: exact recovered Stage 09.8G source; build 0.9.5-map.56, schema 46. Compared 809 runtime/public/test/migration entries against the archive, 0 differences. No gameplay, schema or art changes.

## Method
96 completed real authenticated createCombat handler simulations on fresh in-memory full-schema databases, Node 22.16.0, deterministic LCG seeds trial*1931. Enemy HP and stats unmodified. Fixtures seed earlier victories and grant only pre-target campaign equipment, legal skill allocations, enhancements and socket bonuses; no Tower gear, equipment stars, titles, relics, companions or genuine acquisition runs. Advanced class flags are seeded. Full starting HP/MP, at most two potions, fixed ability priority and healing strategy; fair-play timing disabled for offline simulation. End health may reflect a level-up refill; use turns rather than end health to compare. Not a natural progression or live Windows playtest. Initial 576-fight batch exceeded execution limit and produced no usable output; replaced with five completed independent batches.

## Results
| Target | Level | Enhancement | Gems | Base wins / attempts | Advanced wins / attempts |
|---|---:|---:|---:|---:|---:|
| abyssal_gatekeeper | 85 | 10 | 2 | 3/6 | 6/6 |
| abyssal_gatekeeper | 95 | 8 | 2 | 12/12 | 12/12 |
| abyssal_gatekeeper | 100 | 15 | 3 | 12/12 | 12/12 |
| demon_ashmaw | 95 | 8 | 2 | 4/6 | 6/6 |
| demon_trial_sovereign | 95 | 8 | 2 | 0/6 | 2/6 |
| demon_trial_sovereign | 100 | 10 | 2 | 0/6 | 3/6 |

## Economy findings
- Six main territories award 37,955 gold on one clear at catalog values. Earlier regions, repeats, hunts, tower and other gold sources are excluded. Expected direct enhancement cost for the six-item Gate fixture (sum cost/success chance, independent attempts, no transfer or discounts): +8 115,219 gold; +10 226,598; +15 1,669,773. These are synthetic full-set estimates, not actual player expenditure. A full natural acquisition/transfer/earnings model is required.
- All five first-clear Demon Trials award 28 shards. Repeat wins yield 1/1/2/2/3 shards, no direct gold or XP. Five stars cost 101 shards/item, 606 for six slots. After 28 initial shards, a full set needs another 578; 193 Sovereign replay victories if all are successful, or 65 complete repeat sweeps (325 fights, 585 shards), ignoring failed attempts.
- Level-95 trial fixture potion gold averaged 1,610 for Ashmaw base attempts, 939.17 advanced; Sovereign 1,610 base / 1,576.67 advanced. First-clear rewards can fund some preparation, but repeat wins award no direct gold: sustained potion/restore spending may force outside farming. Free mail potions and other earnings exist; no claim of actual net player costs.
- Level 95 +8 with rank-2 gems: all base classes win both Gatekeeper seeds without promotion or equipment stars. Ashmaw base warrior and ranger narrowly lost (5 and 187 enemy HP remaining). Sovereign is difficult even at level 100 +10 without equipment stars. Do not weaken campaign bosses or impose gates based on these small samples.
- Recommendation for next stage: sample many more seeds for early trials and compare lower-cost/no-gem profiles; simulate individual shard-funded equipment-star upgrades and replay sustainability; evaluate replay gold or cheaper recovery without creating an exploit. Keep earned-shard historical schedule immutable unless migration-safe design is established.

## Release status
No new regression suite run in 8H; 525/525 is historical 8G result. No source changes, no installation. Next: economy and early-trial balance, full star/transfer testing, broader encounter sampling, Windows save-safe playtest. Main route requires only Abyssal Gatekeeper, Demon Trials and class advancement optional. Region 03 not yet playable.
