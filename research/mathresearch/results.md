# What changed in the R4 duel trials?

[Research index](README.md) · [Reproduction and caveats](method.md) · [Summary CSV](discovery.csv) · [Item and slot CSV](items.csv) · [Cast and positioning study](cast-study.md)

**Test the time between effective attacks first.** Against a moving, attacking machine, the reactive melee policy won in a median 4.48 simulated seconds. The reactive offensive focus shortcuts needed 23.48 seconds among wins. These are deliberately restricted play styles. They expose a pacing problem to investigate rather than a 5.24× damage deficit to correct.

## What was counted

The discovery run pairs seeds 0–511 across 55 equipment/action choices, five machines, two player policies and six scenarios. That gives **1,689,600 complete duel records**. Each scenario has 115,200 melee observations per policy and 25,600 offensive focus shortcut observations per policy. The reactive controller attempts lateral dodges when available. The press controller approaches, holds and never rolls. It does not retreat. Both repeat one action, have persistent targeting and start each duel with full health and reserve. There were no discovery timeouts.

The 45 melee actions and ten offensive focus shortcut entries are separate strata. Repeated focus spells on different items are counted as slots. The shortcuts include three Lances, four Halos and three Moths entries. Utility, mixed play, links and charged actions are outside this moving-target test. The fourth damaging spell, Waltz, is available through Cast and gets its own [separate comparison](cast-study.md).

## Change one thing and observe the result

| Scenario | Melee median win, reactive | Focus median win, reactive | Focus wins, reactive | Focus wins, no rolls | Focus time change when both won, reactive |
|---|---:|---:|---:|---:|---:|
| R4 stats | 4.48 s | 23.48 s | 98.95% | 39.87% | — |
| Enemy HP +25% | 5.93 s | 28.77 s | 96.42% | 0% | +6.94 s |
| Enemy damage +15% | 4.48 s | 22.93 s | 97.58% | 31.72% | 0.00 s |
| Both HP and damage matched across sides | 4.47 s | 23.48 s | 98.95% | 39.87% | 0.00 s |
| Enemy HP/damage +18%/+8%, hero damage/HP +12%/+6% | 4.87 s | 26.43 s | 98.29% | 31.83% | +1.90 s |
| Offensive focus damage +25% | 4.48 s | 17.52 s | 99.77% | 62.00% | −5.51 s |

The matched case increases machine HP and hero damage by 25%, and hero HP and machine damage by 15%. Percentages are rounded. Median and 90th-percentile times use the nearest winning rank. Final column is the mean change using the exact same seed, policy, enemy, equipment and action, restricted to wins on both sides.

### Why the damage-only case looks faster

Adding 15% enemy damage removes 350 reactive shortcut wins and adds none. The remaining wins are faster as a group, although their paired mean change is zero. A dashboard that only showed the winning median would call a deadlier game faster. Always report which trials dropped out.

### Why a general focus buff is a weak first move

At the no-roll setting the +25% focus experiment gained 5,665 wins. With reactive dodges it gained 211. In both cases combat shortened. But Arc Lance on a retreating policy already reached 640/640 baseline wins across the separate position test. A flat buff benefits a strategy that already avoids nearly all attacks. First log time at long range, enemy attack starts, the second Moths contact, and time waiting for a shared cooldown after utility.

### Why the melee results need another test

All melee rows won in these fresh encounters, including the increased pressure cases. That is a ceiling in the measurement. The median winning time and incoming damage remain informative. The baseline reactive melee controller lost 17.74 HP on average. The enemy-life stress moved that to 24.31. Nominally better dodging also delayed some finishes. The reactive and no-roll policies took 17.74 and 17.48 mean damage on baseline melee, respectively. Neither policy represents a skilled human rotation.

A meaningful next test is a linked sequence of encounters at partial health with no automatic HP reset. Also mix spells and melee, vary target acquisition delay and test the user's actual input. Do not conclude that every melee weapon is equivalent because they all won.

## Where to look by opponent

Unmodified R4, reactive policy. Times are simulated winning medians. HP lost and attack starts average all outcomes.

| Machine | Melee time | Focus shortcut time | Mean lost HP, melee / focus | Mean machine attacks started, melee / focus |
|---|---:|---:|---:|---:|
| Rook | 3.73 s | 19.67 s | 16.31 / 27.54 | 1.64 / 6.65 |
| Kilnback | 6.15 s | 33.92 s | 23.52 / 46.59 | 1.92 / 8.60 |
| Loomstalker | 3.57 s | 19.52 s | 14.84 / 32.16 | 1.53 / 8.00 |
| Trunnion | 5.22 s | 27.40 s | 24.69 / 38.76 | 1.82 / 6.92 |
| Ray | 4.28 s | 19.70 s | 9.34 / 26.08 | 1.03 / 5.49 |

Kilnback is the clearest durability check for spell timing. Trunnion is the stronger aligned-wall check. For Ray, separate a legitimate minimum-range counter from cases in which the walk-clearance condition rejects a large share of enemy moves. An attack start is distinct from a successful contact.

## Why one weapon rank is misleading

Across the five enemies with equal weights, Thornwheel J had the fastest no-roll melee median (2.80 s). With attempted dodges, Rivet K and Sunken Crown K each had a 3.27 s median, but their 90th percentiles differed (5.08 s and 4.15 s). Rift Talons L took 6.58 s at the reactive median and 10.10 s at its 90th percentile. These are one-button policies, and the weapon family changes reach, payment and which opponents get time to strike. Look at [full route timing](weapons.csv) before changing costs.

For every new trial, summarize total wins, timeouts, winning time distribution, incoming damage, attack starts and lost versus gained wins. Use a held-out input block to check direction. Real browser and phone sessions remain necessary before shipping any proposed change.
