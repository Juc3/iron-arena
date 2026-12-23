# Can a focus solve the encounter through positioning?

[Research index](README.md) · [How to reproduce](method.md) · [Cast results](cast.csv) · [Position results](position.csv)

**Answer for this fixture.** Changing the movement rule while leaving damage unchanged moved Arc Lance from 224 to 640 wins in 640 baseline no-roll trials. This is strong evidence that a stationary damage table cannot price ranged safety. It is not a promise that a player wins every fight with that spell.

## Which spell paths were tested?

The five foci offer ten damaging shortcut slots in total, including repeats of the same protocol across items. The independent Cast selector permits four offensive choices on every focus, including Furnace Waltz. That makes 20 equipment/spell cells. This test does not give the character extra cooldowns or melee options.

The Cast comparison contains 128 seed indices × 5 machines × 5 foci × 4 spells × 2 movement responses × 3 scenarios = **76,800 rows**. The 38,400 overlapping shortcut rows were compared field by field against the corresponding main trials and matched. Repeats across gear are controls, not 76,800 different people. The movement comparison adds **51,200 rows** for five alternative movement settings on Glass Choir, two scenarios, two responses, four spells, five enemies and the same 128 indices. It reuses the original reference rows.

### Unmodified R4 stats, reactive policy

Each line pools five foci. The bot tries a lateral roll during an observed enemy windup when it can. Winning time excludes defeats. All other means include every outcome. Time is in simulated seconds.

| Cast choice | Wins / 3,200 | Median win | 90th percentile | Mean HP lost | Contacts per commit |
|---|---:|---:|---:|---:|---:|
| Furnace Waltz | 3,180 | 16.53 | 27.78 | 28.59 | 2.59 of 3 |
| Kiln Halo | 3,195 | 19.45 | 31.70 | 31.49 | 1.00 of 1 |
| Arc Lance | 3,195 | 20.47 | 34.25 | 30.20 | 1.00 of 1 |
| Arc Moths | 3,135 | 27.32 | 42.90 | 42.35 | 1.38 of 2 |

The contact rate includes a duel's final activation, which can terminate early on a kill. It is a realized event count, not an isolated aim accuracy estimate. Differences reflect spell geometry, range, recovery, exposure and enemy behavior together. Waltz is fast but has fewer wins than Halo or Lance. The slowest option here is Moths, whose two-hit ceiling often goes unused.

### Health stress with no dodge

With each spell's original approach rule, increasing only enemy HP by 25% reduced the no-roll win rate of Lance, Halo and Moths to zero. Waltz retained 1,920 of 3,200 wins (60%). The matched wins took 3.54 s longer on average. In the reactive group the same higher-life opponents still allowed 99.06% of Lance trials and 92.34% of Moths trials to end in victory. A player population with a different mix of movement strategies would see a different difficulty spike.

## Isolating movement

Hold equipment, single-spell policy, attack numbers and seed index fixed. The standard policy approaches casting distance and stops. The close policy continues to 2.23 units. The retreat policy backs away when too close. It has automatic target bearing and no human reaction cost for aiming. Each row below contains 128 trials per enemy, or 640 total, on Glass Choir with **Arc Lance, no roll**.

| Start and policy | R4 wins | Wins with +25% enemy HP | R4 mean HP lost | Mean enemy starts | Mean rejected candidates |
|---|---:|---:|---:|---:|---:|
| Center, approach then hold | 224 | 0 | 93.52 | 6.32 | 0.65 |
| Center, continue close | 128 | 49 | 91.54 | 6.08 | 4.72 |
| Center, retreat | 640 | 640 | 5.85 | 0.84 | 0 |
| More runway, retreat | 640 | 640 | 0 | 0 | 0 |
| Near wall, retreat with small lateral offset | 640 | 640 | 5.37 | 0.96 | 0.005 |
| Same wall, perfectly aligned | 512 | 384 | 56.89 | 3.72 | 36.97 |

**Why this changes the balance question.** With more runway the enemy never started an attack in the baseline Lance test. Increasing monster damage cannot change a zero-contact encounter. If the same behavior survives integrated testing, compare starting separation, navigation and a readable ranged response before tuning the raw hit.

### A reproducible wall case

Both actors shift 16 units toward the back wall. Change the hero's initial x from a small seeded offset in [−0.8, 0.8) to exactly zero. The enemy stays on x=0. In the aligned test an observed decline of 128 wins comes entirely from Trunnion. This is a deliberately strict symmetry test. Its prevalence in ordinary runs is unknown.

| Enemy | Offset wins / 128 | Aligned wins / 128 | Mean starts when aligned | Mean rejected candidates when aligned |
|---|---:|---:|---:|---:|
| Rook | 128 | 128 | 2.00 | 54.42 |
| Kilnback | 128 | 128 | 2.00 | 88.65 |
| Loomstalker | 128 | 128 | 6.71 | 0 |
| Trunnion | 128 | 0 | 6.00 | 0 |
| Ray | 128 | 128 | 1.91 | 41.79 |

To reproduce the split, filter the raw wall and line CSVs to `scenario=live, policy=press, action=arc` and group by enemy. Look at the machine's ability to commit. The clearance probe can repeatedly reject candidates until an escape lane exists. A count of 88 rejections does not mean 88 attacks were dodged. The whole-body game, camera, lock constraints and touch inputs need direct testing before calling this a bug. Do not loosen the clearance condition to raise enemy DPS.

## Implications for future tuning

1. **Separate misses from unavailable time.** Record cast commits, contacts per commit, time spent waiting for the shared cooldown, lost casts and enemy attack opportunities. A more reliable second Moths contact has different consequences from buffing every Moths hit.
2. **Check closing distance in both directions.** In the no-roll baseline, moving closer raises Moths wins from 20% to 40% and lowers Halo from about 58% to 20%. Waltz is the control because it already uses the chosen close threshold. Every close-control Waltz record matched its original row.
3. **Validate extremes with real inputs.** Test exact alignment and small offsets on both sides of the wall. Repeat with touch aim, manual lock loss and a mixed spell rotation. Include an expert retreating player and a new player who stands still. The simulated bot always knows the target position.
4. **Keep an explicit safety check.** Show the warning, preserve feasible walk-clearance and log when an encounter spends long periods without an eligible enemy attack. A safer ranged option may be desirable. Infinite free pursuit loops and a lethal corner trap should both be tested.
