# Iron Arena • scaling research

December 22, 2026 · [Arsenal Lab R4 source](https://github.com/Juc3/iron-arena/tree/df551470f3271e02963768c78749b5bb84e45b6f) · branch `mathresearch` · research only

**Recommendation for Adeep:** preserve fixed practice duels. Compare optional challenges one variable at a time. Start with enemy attack opportunities, player recovery and spell contact reliability before raising health across the roster. Check whether any level increase changes an actual attack count or a survivable mistake.

## Three findings to take into the next tuning pass

1. **A 5% increase is not small everywhere.** Raising enemy HP by 5% requires another action in 74 of 300 melee matchups and seven of 20 offensive spell matchups at full contact. Raising enemy damage by 5% moves the lethal hit earlier for five of ten attacks.
2. **Matched scaling can change the winner of a race.** With +25% HP and +25% per-hit damage, nine of 320 full-contact counts change. Anvil needs a third hit on Lantern Ray because of a one-point shortfall. Check integer thresholds before judging a curve from average DPS.
3. **Measure access to damage.** The 15 melee items can start a new move after their own recovery and cooldown. The five foci share a single spell timer across all actions. No J/K/L focus shortcut offers Furnace Waltz. The separate Cast selector does. Test those two input paths independently. In the no-roll Lance test, retreating changed the result from 224 to 640 wins in 640 trials, without a damage change.

## Where to look

| Question | Read |
|---|---|
| Which current values and code paths matter? | [Iron Arena baseline, timing and examples](iron-arena.md) |
| How do RPGs layer stats, equipment, world tiers and rewards? | [Diablo I, II / Resurrected, III, IV and Immortal](diablo.md) |
| How do motion, defense, reinforcement and enemy cycles interact? | [Dark Souls I, II and III](dark-souls.md) |
| How do temporary upgrades, room pressure and voluntary difficulty work? | [Hades I and II](hades.md) |
| What should be tried and what should remain fixed? | [Design options and failure checks](design.md) |
| What changed in 1,689,600 paired-input duel trials? | [Results and interpretation](results.md) · [Scenario data](discovery.csv) · [Items](items.csv) |
| How do approach distance and arena walls change a caster’s survival? | [Spell and movement study](cast-study.md) |
| How do I reproduce the combat experiments? | [Experimental method and limitations](method.md) |
| What does each melee route actually buy? | [105 weapon routes](weapons.csv) · [320 outgoing thresholds](thresholds.csv) · [10 incoming attacks](incoming.csv) |
| How sensitive are the breakpoints? | [0–30% sweep](sweep.csv) · [Custom calculator](sweep.py) |

## Quick check for a proposed balance change

Run from the repository root with Python 3.10+ and Node 22+. No package installs or network access are required for the research tools.

```sh
# Enemy HP, enemy damage, player damage, player HP, in that order
python research/mathresearch/sweep.py 1.18 1.08 1.12 1.06
# Run eight fresh seeds with the unmodified R4 numeric parameters
node research/mathresearch/duels.mjs 8 0 live > /tmp/iron-smoke.csv
```

The first command reads committed baseline tables. Regenerate the tables with [breakpoints.mjs](breakpoints.mjs) first if combat data change. The second imports the game modules directly. Both keep game files untouched.

## Handoff checklist

- Record source SHA, candidate ID, seed range, movement policy, starting resources, tempo and device. Keep the current item/family distinction.
- Compare wins, losses, timeout rate, median and 90th-percentile winning time, incoming damage, enemy attack starts and deferrals. Inspect raw traces around any changed kill or survival threshold.
- Validate control paths in browser play. In particular, combine melee with casting, interrupt a windup, switch focus, and carry low HP into the next Endless encounter. Repeat at 100%, 115% and 125% tempo.
- Treat game-specific coefficients in the reference chapters as versioned examples. The [design proposals](design.md) are separate from R4 behavior. No change to public gameplay, rewards or difficulty is implied.
