# Stage 09.8I — Early Demon Trials balance and replay economy
December 8, 2026. Build 0.9.5-map.57; schema 46 unchanged. Baseline recovered 09.8G / audit 09.8H.

## Implemented
- Ashmaw: HP 13,200 → 11,200; attack 305 → 285; defense 128 → 116; evasion 9% → 5%.
- Soulreaver: HP 14,100 → 13,100; attack 314 → 305; defense 133 → 128; evasion 11% → 9%.
- Other three Demon Trials, all main campaign bosses, first-clear XP/gold, immutable historical shard schedule, and star costs/bonuses unchanged.
- Repeat victories award 1,750 / 1,900 / 2,050 / 2,200 / 2,400 gold respectively plus existing 1 / 1 / 2 / 2 / 3 shards. No replay XP. Rewards settle inside existing combat transaction, including previously begun replay fights. Previously settled victories are not retroactively paid. Defeat/flee earns no trial rewards. Encounter UI shows replay reward. No migration, no artwork changes, no player saves included.
- Main campaign remains independent: defeating Abyssal Gatekeeper discovers Region 03; Demon Trials and promotion are optional. Region 03 travel is not implemented.

## Verification
48 completed authenticated combat handler simulations, seeded prepared level-95 characters with +8 gear, 2-star gems, zero equipment stars; two seeds per class per trial. Ashmaw base 12/12 and advanced 12/12; Soulreaver base 11/12 and advanced 12/12. The base Ranger lost one Soulreaver attempt with 87 enemy HP remaining. No claim of population win rates or natural acquisition. Maximum modeled potion purchase cost per attempt 1,610 gold. Replay rewards can cover that modeled potion cost on successful runs, not necessarily losses, recovery or gear costs. Earlier trials were intentionally made easier than the Gatekeeper to support farming; this and reward values are provisional balance decisions.

Authenticated settlement test confirms first clear unchanged, replay gold and zero XP, legacy in-progress zero-gold replay receives new payout, receipt replay cannot double pay, flee no award, shard balance unchanged. Fixture adjusts enemy health to exercise settlement; not a difficulty test.
Full suite: 526/526 passes across three nonoverlapping batches (201 + 171 + 154), 119 test files, no skips. Initial run 514/526; twelve outdated build-number regex assertions updated. Uninterrupted rerun timed out after 440 reported passes; discarded as incomplete, replaced by complete batches. Existing catalog test now tests increasing difficulty within the five trials, not relative to the main-route boss; historical release assertions updated to build 57. All other assertions retained.

## Remaining
Natural campaign earnings/XP and enhancement transfers need audit; no global enhancement price changes made without a natural economy model. Star-funded combat simulation, full star/enhancement transfer behavior, broader encounter balance and Windows playtesting remain outstanding. No installation yet.
