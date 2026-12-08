# Stage 09.8J — Equipment star combat and Trial Tower audit
December 8, 2026 | Build 0.9.5-map.57 | Schema 46 | Read-only gameplay audit

## Method and results
228 completed fights through authenticated actual combat start/action handlers in disposable full-schema SQLite databases, deterministic RNG seeds 1931 and 3862 (Sovereign), seed 1931 (Tower). 190 victories, 38 defeats, no unfinished fights. Six base classes and corresponding advanced classes. Matched prepared builds, fixed action-selection policy and identical starting gear, skills, level, enhancements and gems within comparisons. No real saves. Synthetic prerequisite victories, promotion and gear setup; the actual star spending function consumed shards from seeded earned-victory records inside a transaction, with exact ledger debit assertions. This models combat, not natural acquisition, affordability, trial farming time or human strategy. No combat enemy stats were overridden. Potion selection follows the inherited two-use policy; the anti-automation guard is not part of this handler fixture.

### Demon Sovereign (72 fights)
Level 95, +8 enhancements, rank-2 gems, six campaign reward items obtained before the Sovereign; no high Tower rewards. Every class sampled twice per condition.

| Stars on each of six equipped items | Shards spent | Base wins | Advanced wins |
|---|---:|---:|---:|
| 0 | 0 | 0/12 | 5/12 |
| 2 | 90 | 4/12 | 6/12 |
| 5 | 606 | 7/12 | 12/12 |

Stars provide meaningful improvements. Max stars are expensive, and this audit does not justify requiring them or making the Sovereign mandatory. Preserve the existing Sovereign stats and star bonuses pending wider economy/strategy analysis. All main campaign unlock rules remain unchanged.

### Late Tower benchmark (108 fights)
Level 95, +8, rank-2 gems; same six campaign reward items as Sovereign; floors 31, 45 and 50; all six classes in base and advanced states, 0/2/5 stars per slot, one seed per combination. All 108 won. Floor 50 mean victory turns: base 17.0 / 16.2 / 14.2, advanced 13.0 / 11.8 / 10.8 at 0/2/5 stars. No upgrade requirement and little late-game danger in this sample. Tower gear above floor 30 was not used.

### Early Tower benchmark (48 fights)
Level 55, +5 or +8, rank-2 gems, zero equipment stars; matched gear: Glacier Tyrant’s Edge, Sovereign Crown (floor 25), Regent’s Bulwark, Rimeclad Striders, Glasswing Signet, Frostbound Pendant (floor 28). Prior frontier victories limited to first two territories. Floor 30 and 31; all six base and advanced classes, one seed per condition. 48/48 wins. With +5, mean turns floor 30: base 7.7, advanced 5.8; floor 31: base 9.5, advanced 7.3. Floor 30 accessibility is consistent with the roadmap; floor 31 jump is insufficient in these prepared builds. This does not establish actual difficulty at every prior floor or natural gear acquisition.

## Recommendations and next stage
- Keep floors 1–30 intact for now. Audit floors 31–50 at their intended progression levels, increase difficulty gradually with milestones at 35/40/45/50 and validate base/advanced and star builds. Use combat difficulty, not mandatory promotion or star gates. Do not raise main campaign difficulty based on Tower findings.
- Audit natural earnings, leveling, gemstone fusion and enhancement transfer economy before adjusting enhancement prices or shard schedule. Six two-star items cost 90 shards; six five-star items cost 606. Preserve the immutable earned-shard schedule, existing enhancement and socket systems, and the optional nature of Demon Trials.
- Complete star/enhancement transfer, equip and buyback edge-case checks, final regression, Windows playtest and save-safe installer later. No installation now.

## Integrity and reproducibility
Compared all 809 archived src/public/test/migration files against exact Stage 09.8I full source ZIP, all byte-identical. No gameplay change or new version. Prior full regression 526/526 is inherited, not rerun during this audit. The documentation-only ZIP is an overlay, not an installer. Script and all raw result rows included. Apply overlay to exact 09.8I game source; run from game directory using Node 22.16.0:

```sh
TARGETS='[[6,5]]' PROFILES='[[95,8,2]]' SEEDS=2 STARS='[0,2,5]' node docs/STAGE09_8J_STAR_COMBAT_SAMPLE.mjs
TARGETS='[[7,31],[7,45],[7,50]]' PROFILES='[[95,8,2]]' SEEDS=1 STARS='[0,2,5]' node docs/STAGE09_8J_STAR_COMBAT_SAMPLE.mjs
TARGETS='[[7,30],[7,31]]' PROFILES='[[55,5,2],[55,8,2]]' SEEDS=1 STARS='[0]' EARLY=1 node docs/STAGE09_8J_STAR_COMBAT_SAMPLE.mjs
```
The first two Sovereign seed batches were run separately with START_SEED=1 and 2. These commands use POSIX shell syntax. No real player data or credentials included.
