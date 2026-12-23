# Iron Arena R4 • the actual numbers

[Research index](README.md) · [Method](method.md) · [Weapons](weapons.csv) · [Hit thresholds](thresholds.csv) · [Incoming attacks](incoming.csv)

**Reference build** [Juc3/iron-arena at df55147](https://github.com/Juc3/iron-arena/tree/df551470f3271e02963768c78749b5bb84e45b6f) · Arsenal Lab 0.0.2. The tables below describe that snapshot. They are not a description of the public build.

## Start here before adding a level system

R4 already has meaningful scaling through per-item damage and reserve factors, weapon commitment, multi-hit windows, range, enemy spacing, movement and cooldowns. Regular duels use fixed machine stats. In Endless, the game chooses one of five machines, excludes the immediately previous ID, waits about 0.42 simulated seconds after defeat and retains the player's state between these spawns. The round counter does not multiply machine HP or damage. A round-based power curve would be a new feature. A sequence of fresh duels cannot establish survival in Endless.

### Which part owns which number?

| Concern | Source and behavior |
|---|---|
| World and order | [game.js](../../dist/game.js) — see `deployMachine`, `spawnEndless`, `advanceEndless`, `beginPlayerAttack`, `stepDuel` and `castWith`. Spell resolution precedes melee, and a lethal player melee hit ends the encounter before incoming contact resolves. |
| Player and machine hits | [combat-core.js](../../dist/combat-core.js) — defaults to 100 hero HP. Hit window, footprint, generation, life and contact identity gate damage. A dodge consumes that contact. HP loss is clipped to remaining life. There is no ordinary random miss or critical roll. |
| Gear | [arsenal-registry.js](../../dist/arsenal-registry.js) — item identity selects a motion family. Melee cost and damage each use `max(1, round(base × itemFactor))`. The active record and family ID have different jobs. |
| Move data | [forge-moves.js](../../dist/forge-moves.js), [forge-combos.js](../../dist/forge-combos.js), [forge-charge.js](../../dist/forge-charge.js) — normal moves, linked variants and charged variants are authored first. The equipment factors apply to the selected variant. |
| Resources | [motion.js](../../dist/motion.js), [combat-input.js](../../dist/combat-input.js), [forge-physics.js](../../dist/forge-physics.js) — 60 Hz, reserve capacity 100, 29/s outside roll and committed melee, roll cost 25. A roll lasts 0.68 s with invulnerability over [0.13, 0.31) s. The ordinary input buffer is 0.12 s. |
| Machine behavior | [combat-lab.js](../../dist/combat-lab.js), [roster-runtime.js](../../dist/roster-runtime.js) — HP, footprint-aware steering, candidate selection and a 16-direction walk-clearance probe with a 24-tick reaction allowance. A deferral is a rejected attack opportunity. |
| Spells | [combat-spells.js](../../dist/combat-spells.js), [aoe-protocols.js](../../dist/aoe-protocols.js) — the three original protocols and three area protocols share reserve and one cooldown. The cast has to finish before spending reserve and starting cooldown. |

## Enemy and player scaling

**Lethal contact** counts repetitions of one attack that would take a fresh player to zero HP with no mitigation. The real machine alternates moves, may defer, and may miss. Attack names here follow the two slots in the core table.

| Machine | HP | Travel speed | Target / collision radius | Damage A / B | Lethal contact A / B |
|---|---:|---:|---:|---:|---:|
| Bell Rook | 85 | 0.97 | 0.86 / 1.38 | 16 / 13 | 7 / 8 |
| Kilnback | 140 | 0.54 | 1.14 / 1.14 | 21 / 15 | 5 / 7 |
| Loomstalker | 78 | 1.23 | 1.04 / 1.04 | 14 / 16 | 8 / 7 |
| Trunnion | 115 | 0.74 | 1.23 / 1.23 | 20 / 17 | 5 / 6 |
| Lantern Ray | 90 | 0.91 | 1.29 / 1.29 | 16 / 12 | 7 / 9 |

Two non-obvious effects determine incoming pressure.

1. **Range can dominate attack damage.** Ray's sweep has a 1.55 minimum range and 4.40 maximum. A close attack and a long cast can provoke different enemy moves. Rook's collision radius is larger than the target radius used in steering. Test both near and far starts.
2. **One damage point can cost a mistake.** At 100 HP, changing 16 to 17 moves the lethal hit from seven to six. Going from 20 to 24 leaves it at five. The next threshold is 25. At 100 HP, one Shell against 21 reduces that contact to 11 and changes the lethal hit from five to six. Against repeated 16s the same single use leaves it at seven. Guard can still be useful against a mixed sequence.

[Incoming CSV](incoming.csv) gives all ten moves, ranges, timing, one-Shell cases and a +15% damage stress. Preserve the ability to walk clear with no reserve. Global enemy speed, shortened telegraphs and changing area footprint at once would invalidate the existing guarantee being sampled.

## Weapon route economics

[J/K/L, hold-L and link CSV](weapons.csv) includes 105 isolated routes. The five original J moves illustrate why a single DPS rank is incomplete. These are fixed-range, fully connected tests, with a fresh 100 reserve and no incoming pressure.

| Original J | Damage / reserve | Reach | First contact tick | Cycle ticks | Burst DPS | Long-run ceiling | 85 HP time | 140 HP time |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Rivet | 25 / 15 | 2.13 | 20 | 45 | 33.33 | 20.54 | 2.583 s | 4.083 s |
| Anvil | 45 / 30 | 2.28 | 41 | 81 | 33.33 | 19.56 | 2.033 s | 5.183 s |
| Survey | 29 / 20 | 3.24 | 28 | 56 | 31.07 | 18.44 | 2.333 s | 4.200 s |
| Weavers | 20 / 12 | 1.66 | 17 | 42 | 28.57 | 19.10 | 3.083 s | 4.483 s |
| Aegis | 30 / 19 | 1.83 | 26 | 54 | 33.33 | 20.15 | 2.233 s | 4.033 s |

Rivet and Anvil have the same burst rate here. Anvil wins the 85 HP race and loses the 140 HP race. Three Anvil hits total 135 and spend 90 reserve. The fourth requires recovery. Carillon's 51-damage J reaches 153 across three hits, but each costs 35. The fixed target dies at 3.400 s including the small reserve wait. Compare Caldera's 47 × 3 = 141 at 32 per strike, which finishes at 3.383 s. Larger damage is not automatically faster.

**How to read the CSV.** The dummy stands one unit directly ahead. Ticks are one-based from the first input. A full cycle includes the cooldown before another start. A kill ends on the damaging tick. Burst rate is full damage divided by that cycle. For monotonic long-run reserve balance the average cycle cannot be shorter than `max(cycleTicks/60, busyTicks/60 + cost/29)`. The ceiling ignores misses and includes no extra dodge reserve. Both the cash balance and loss of recovery during a roll matter.

- The charged trial begins holding after the previous action is ready. Holding can overlap idle reserve generation here. It does not assume pre-charging during another swing. The table assumes 100% tempo and rounds the real-time hold up to a 60 Hz input sample. The bound is specific to this policy.
- A link requests the permitted follow-up on the first eligible confirmed tick. In the full-route test both are affordable. Repeated routes skip a link if it cannot be paid while eligible. An activation in a linked row counts the opener. The contact sequence shows the full payable route.
- The two beats of a dual strike are contact opportunities, not two purchases. Weavers L costs 22 and resolves at ticks 18 and 31 for 12 each. A miss on one beat cuts a nominal 24 to 12. A once-per-attack bonus must explicitly choose which event receives it.
- Oathglass Point narrows the opening sweep's footprint. Unit-distance dummy tests cannot measure its real aiming penalty. Item scaling preserves family clocks but modifies the integer result. Eclipse's L rounds `12 × 1.03` back to 12. This bonus is invisible on that contact.

## Spell and focus economics

| Spell | Reserve | Windup / cooldown | Best damage per commit | Ideal repeat DPS | Limiter |
|---|---:|---:|---:|---:|---|
| Arc Lance | 31 | .36 / 3.30 | 15 | 4.10 | Live lock, range 7.2 and projectile travel |
| Arc Moths | 28 | .42 / 4.60 | 24 | 4.78 | Eight paths share two hits at 12, .72 s rearm |
| Furnace Waltz | 27 | .40 / 4.20 | 27 | 5.87 | Moving sector, three hits at 9, .44 s rearm |
| Kiln Halo | 30 | .38 / 4.00 | 18 | 4.11 | One expanding rim contact |
| Flux Pin | 13 | .28 / 4.20 | Utility | — | Mark for 3.8 s, slowed steering and a melee refund |
| Temper Shell | 23 | .32 / 5.50 | Utility | — | One damaging contact within 2.8 s, rounded-up half damage |

Repeat DPS is `damage cap / (windup + cooldown)`, a continuous ceiling without misses or ticks. It is not a prediction of duel duration. Moths and Halo stay anchored to the cast point. Waltz moves with the player. Hit and duration budgets remain attached to one effect and one encounter. The spell list is available through **C / Cast**. The five foci remove melee and map J/K/L to three shortcuts apiece.

| Focus | J | K | L |
|---|---|---|---|
| Glass Choir | Moths | Lance | Halo |
| Cinder Orrery | Halo | Moths | Shell |
| Null Canticle | Halo | Flux | Lance |
| Sable Codex | Halo | Shell | Flux |
| Thunder Reliquary | Moths | Lance | Shell |

No shortcut includes Waltz. Testing only shortcuts misses the strongest continuous cap. Flux refunds `min(8, ceil(.35 × moveCost), missingReserve)` on the next eligible melee contact. A focus cannot redeem that component. Spending on a utility spell also delays the next offense through the shared cooldown. It is risky to classify the five foci as five distinct damage classes.

An extra **Halo** cast takes about 4.38 s before other delays. Ray has exactly 90 HP, five perfect Halos. At 91 HP it needs six. For a 140 HP Kilnback the optimal single-protocol counts assuming all possible contacts are 10 Lance, 6 Moths, 6 Waltz or 8 Halo. These are optimistic lower bounds. Even 6 perfect Waltzes entail five repeat intervals and an initial windup before the last cast releases.

## Hit-threshold sweep

[Thresholds](thresholds.csv) contains 15 melee items × 4 standalone routes × 5 machines, plus 4 offensive protocols × 5 machines. This test ignores movement and assumes full contact. It counts actions, not time. `K = ceil(HP / (damagePerHit × contacts))`. The first HP needing an extra action is `K × fullDamage + 1`. To save one action, each hit must reach `ceil(HP / ((K−1) × contacts))` when K > 1.

| Group | Rows | No HP headroom | Changes at +25% HP only | Changes at +25% HP and damage |
|---|---:|---:|---:|---:|
| Normal J/K/L | 225 | 19 | 196 | 7 |
| Hold-L | 75 | 4 | 54 | 2 |
| Offensive casts | 20 | 2 | 19 | 0 |
| All | 320 | 25 | 269 | 9 |

Example of a rounding reversal — Anvil J hits Ray twice at 45 × 2 = 90. Matched +25% produces `round(45 × 1.25) = 56` and `round(90 × 1.25) = 113`. Two hits total 112. Conversely, Aegis L against Trunnion goes from `38 × 3 = 114 < 115` to `48 × 3 = 144` against 144. It saves one. These are integer effects, independent of aiming or policy. If exact parity matters, choose explicit contact budgets at design time or compare internally in fixed units before display rounding.

## Count the two clocks separately

[Game tempo](../../dist/game-tempo.js) changes how much fixed-step time is processed per wall second in combat and Endless. The choices are 100%, 115% (fallback if no valid option is supplied) and 125%. [Charge input](../../dist/game.js) uses `performance.now()` for press and release. Scaling the entire held attack by the game tempo would therefore be wrong.

| Interval | 100% | 115% | 125% |
|---|---:|---:|---:|
| 24-tick walk-clearance reaction allowance | 400 ms | 348 ms | 320 ms |
| 0.92 s Loomstalker windup | 920 ms | 800 ms | 736 ms |
| Nominal 0.18 s dodge invulnerability window | 180 ms | 157 ms | 144 ms |
| Anvil input qualification | 660 ms | 660 ms | 660 ms |

At 125% a 660 ms hold spans approximately 0.825 simulated seconds. Assuming no overlap, estimate wall commitment with `holdSeconds + simulatedActionSeconds / tempoFactor`. Reserve regained during an eligible hold also depends on how many simulation ticks fit inside that wall interval. These conversions ignore rendering delays, tick alignment and time clamping. The duel study reports simulated seconds with synthetic responses, so it cannot measure how a person's reaction changes with this setting. Recheck at real 100%, 115% and 125% before changing action speed.

## Regenerate

```sh
node research/mathresearch/breakpoints.mjs weapons > /tmp/iron-weapons.csv
node research/mathresearch/breakpoints.mjs thresholds > /tmp/iron-thresholds.csv
node research/mathresearch/breakpoints.mjs incoming > /tmp/iron-incoming.csv
```

[Generator](breakpoints.mjs) imports the runtime hit, reserve, variant and link functions. These fixtures are deliberately independent of the moving opponent test. A burst ceiling, full-contact threshold, simulated bot result and measured person playing on a phone answer four different questions.
