# Proposed scaling rules for an Iron Arena experiment

[Research index](README.md) · [Current game](iron-arena.md) · [Calculator](sweep.py) · [Sensitivity table](sweep.csv)

All new values in this chapter are **experimental inputs**. No progression, item, enemy, reward or UI changes ship with these notes.

## 1. Decide what players should notice

An upgrade should sometimes save an attack, unlock a useful sequence or preserve enough reserve to dodge. A harder rematch should introduce one understandable pressure. Keep standard practice, the Rail drill and Armory previews on their existing rules. Put candidate scaling in an optional, seeded test mode and record the active settings at the start of each encounter.

**First comparisons**

1. Repeat the same encounter with a different enemy move order or starting distance. Keep all stats and hit timings fixed. Record any change in missed swings, dodges and attacks completed.
2. Try a single endurance or danger change. Do not secretly adapt the enemy to the currently equipped weapon. Compare each role against the same target.
3. Test a player upgrade while holding enemy values fixed. Show which attacks or survival thresholds it changes. Verify missed or partial multi-hit attacks separately.
4. Introduce more than one modifier only after testing them independently. Measure the joint result.

### What a 5% tier actually does

[Sweep results](sweep.csv) count full-contact thresholds. The 300 melee pairs cover 15 items × 4 moves × 5 enemies. The 20 spell pairs cover four offensive protocols × five enemies. Every row has equal analytical weight. A player does not use every row equally often.

| Increase to enemy HP and incoming damage | Melee pairs needing more actions / 300 | Spell pairs needing more casts / 20 | Enemy moves killing earlier / 10 |
|---|---:|---:|---:|
| 1% | 23 | 2 | 0 |
| 5% | 74 | 7 | 5 |
| 10% | 121 | 12 | 6 |
| 15% | 173 | 13 | 8 |
| 20% | 213 | 17 | 9 |
| 25% | 250 | 19 | 10 |

At +5% in the opposite direction (player damage and HP), 45 melee pairs and three spell pairs need fewer actions. Three enemy moves take more hits to kill. A symmetric increase to **all four** numbers by 5% still changes 18 outgoing action counts through per-hit rounding. This is why a shared level multiplier cannot guarantee a neutral fight.

## 2. Build offensive power as explicit stages

1. **Eligibility.** Keep spatial contact, generation, attack windows, immunity and paid activation authoritative. A rejected event stays zero. Avoid granting a minimum point on an invalid hit.
2. **Reference move.** Start from the variant the player bought, including its grip family, contact count, charged or linked state and item factor. For compatibility, keep today's rounded integer result as rank zero. Avoid applying the equipment factor to it again.
3. **Rank and attribute.** Choose a bounded rank curve. A portable example for r from 0 to 10 is `g(r)=min(r,5)×.02 + max(0,r−5)×.01`, clamped at 0 and .15. It gives +10% at rank 5, +15% at 10. On 25 base damage the candidate hits are 25, 28 and 29 at ranks 0/5/10. A displayed rank that grants no visible contact improvement should still explain its next breakpoint.
4. **Ordinary conditional bonuses.** Add like bonuses in one pool. Track source, condition, duration, cap and event eligibility. Reserve separate multipliers for visibly independent mechanics. A 10% increase applied to a pool already at +100% raises the result by only 5% when it adds ten percentage points.
5. **Independent effects.** Give a proc its own damage, trigger rule, internal cooldown, maximum triggers, target identity and reset. By default a proc cannot trigger itself. A move-wide flat +6 contributes six in total, regardless of whether a move has one or three beats. A per-hit +6 on a three-contact move can add 18. Test and label the distinction.
6. **Defense.** If enabled, use a bounded curve per damage type. Apply consumed shields and protections at one clearly defined stage. Respect the existing one-hit, rounded-up Shell behavior. Record damage prevented and overkill separately.
7. **Resolve once.** Round at a declared boundary, apply at most remaining HP and pay hit-confirmed rewards only for positive damage. Preserve the original hit order during simultaneous lethal events. Unspent effects expire on entity replacement.

**A weapon crossover example.** Suppose Raw contributes 30 regardless of investment and Tempered contributes `24 × (1 + .4 × s)` with normalized stat s between 0 and 1. Their continuous crossover is s=.625. Rounding to nearest means Tempered ties at about .573 and first shows 31 at about .677. Compare the real target's action count as a third threshold. On 90 HP, 30 and 31 still both need three contacts. This is an illustrative alternative to assigning rank letters.

**A critical-hit example.** At 20% chance for a 1.5× total critical, average damage improves by 10%. A 40-damage attack against 90 HP normally needs three hits. Any critical within the first two reaches at least 100. With independent rolls, 36% of such duels end in two, 64% in three, averaging 2.64. Dividing HP by mean damage gives 2.045 and omits discrete overkill. Even taking its ceiling predicts three every time. For an action game, an earned weak point or counter window can provide a more predictable short fight.

## 3. Scale defense and recovery together

For matching armor rating A and positive reference K, a hypothetical reduction is `A/(A+K)`. With 100 HP, K=100 and no other protections, 0/25/50/100 armor yields 100/125/150/200 effective HP in continuous math. This makes the stat easy to price. If K tracks enemy level, higher levels dilute existing armor. Decide whether that loss is intentional and show it.

Two independent reductions of 20% and 25% leave 60%, giving 1.667× effective HP. With a 100 HP pool, −20% damage taken also raises the pre-mitigation value of every 20 HP heal to 25. Regeneration becomes unstable if permanent healing matches sustained post-mitigation enemy pressure. Test interrupted heals, cooldowns, healing denial and maximum charges. An extra life only matters after a lethal hit. A temporary shield only prevents the damage that actually reaches it before expiry.

Separate the following counters.

| Track | Depleted by | Reset condition to test |
|---|---|---|
| Integrity | Resolved damage | Explicit duel restart or intended healing |
| Reserve | Roll, melee start, committed cast | Eligible regen ticks and one-use refunds |
| Guard | Eligible impact | Break, expiry or consumption |
| Stagger | Weighted poise events | Recovery timer, resist window after stagger |
| Status | Accumulation and decay | Proc, expiry, cleanse or encounter replacement |

If introducing a status, hold the total buildup per action fixed on first comparison. A 30-point threshold against 8 per event procs on event four without decay. At 2 events/s, a 3/s continuous decay removes 1.5 between events. Four applications leave 27.5 and a fifth is needed. Budget status damage, interrupts and the additional free attack time it creates.

## 4. Price enemy difficulty by exposure

At fixed enemy contact rate, an initial estimate of relative total harm is

`(enemyHPFactor / effectivePlayerDPSFactor) × enemyHitFactor × enemyContactRateFactor / heroEffectiveHPFactor`

The formula is dimensionless. An enemy with +20% life and +10% damage against an unchanged hero has nominal pressure 1.32×. If the player's effective DPS also grows 10%, it drops to 1.20×. If the hero now staggers the enemy before the next attack it can drop further. Measure starts, deferrals, dodges and committed hits in the actual game.

### Avoid automatic exponential escalation

A repeating +5% compounded over 20 increments yields 2.65×. Applying it both to enemy life and damage gives about 7.04× continuous pressure before other changes. Use explicit tier rows and a cap. For Endless, retain meaningful opponents by changing patterns and encounter conditions after that cap.

| Opponent | First test to run | Existing behavior to preserve |
|---|---|---|
| Rook | Alternate opening attack under the same position seed | Distinct collision and targeting radii |
| Kilnback | Vary the opening distance at baseline HP before adding more life | Slow approach, walkable escape and opportunity to recover |
| Loomstalker | Test flanking angles and player recovery exposure | Shortest existing telegraph and visible charge |
| Trunnion | Test starting lanes and rail alignment | Width-limited hit region and the independent drill |
| Ray | Compare starts inside and outside the sweep's minimum range | Reach and exclusion zone, clear attack alternative |

For a future multi-enemy room, test **simultaneous committed attacks**, not just enemy count. Require at least one feasible escape path across the union of active footprints. One valid escape per attack in isolation does not imply a shared escape. Defer a conflicting attack before changing the player's invulnerability window.

For hypothetical co-op, measure normalized contribution per additional player c. A first HP-only test is `H(n)=H(1) × (1+c × (n−1))`. At c=.6 and three players, a boss has 2.2× life, or 73% of solo time if effective team damage is exactly triple. Shared control, revives, target switching and collisions change that ratio. This does not describe a shipped multiplayer mode.

## 5. Price the reward and the risk

If rewards are paid on victory alone, expected reward per minute is `60 × pWin × reward / (pWin × meanWinSeconds + (1−pWin) × meanLossSeconds + resetSeconds)`. Include timeout probability separately when present. At 90% success, 30 s wins, 20 s losses, 5 s reset and 100 reward, the rate is about 158.8/min. At 70%, 40 s wins, 28 s losses and the same reset, 140 reward returns about 142.0/min. The harder trial needs about 156.6 reward to break even, or 157 whole units. Test reward exploits from fast failures, farming one seed and resetting after favorable rolls.

A campaign curve should specify the expected number of clears per rank and the desired stats at each checkpoint. A separate voluntary challenge can pay a one-time unlock per gear family. Avoid making accessibility choices lower permanent progression by default. For a pure skill leaderboard, record preset, seed, input method, tempo and build version.

## 6. Falsify before implementation

- Preserve the baseline at zero ranks. Compare integer costs, both Weavers contacts, every link, charge qualification, all spell budgets, mandatory rest and first/last active ticks.
- Test ±1 HP or damage at every changed breakpoint. Keep both win-only times and losses. Include stationary, chasing, retreating, interrupted and low-reserve cases.
- Compare full and partial contacts, a missed cast, a target replaced mid-effect, one roll after a paid combo, lethal trades and resets. Repeat with all three tempo settings.
- Keep difficulty readable. Compare the same seed with the stock practice mode and visually verify no attack becomes unavoidable. Measure physical-device input before adopting any timing change.
- Use `python research/mathresearch/sweep.py 1.18 1.08 1.12 1.06` to inspect a candidate. Arguments are enemy HP, enemy damage, hero damage and hero HP. This test changes 73 melee action counts and seven cast counts while preserving all ten lethal-contact thresholds. It is an exploratory comparison, not an approved tuning preset.
