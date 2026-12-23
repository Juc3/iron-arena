# Research method and limits

[Research index](README.md) · [Duel simulator](duels.mjs)

## Authority

- **Game sources** are the read-only Arsenal R4 snapshot [df55147](https://github.com/Juc3/iron-arena/tree/df551470f3271e02963768c78749b5bb84e45b6f). When a design document and code differ, use the actual combat functions at that commit.
- **External mechanics** are linked next to their use. Developer patch notes describe the stated patch, including explicitly identified previews. Wiki formulas, community tables and strategy guides are community reconstructions. They are useful for test cases and may omit integer arithmetic, exceptions or edition differences. No claim of access to proprietary formulas is made.
- **Illustrations** use chosen inputs so the arithmetic is inspectable. **Experiments** apply hypothetical factors to local copies of R4 combat events. **Recommendations** are candidates to test. Nothing here edits the game, declares a tuning target approved or requires a live dependency.
- Scope is player-versus-environment combat, progression and its reward feedback. This is not a drop-rate catalog, PvP rulebook or current build guide.

## Controlled duel experiment

Use Node 22+ from the repository root. No package install is required. Output goes to stdout. The following smoke run produces a header and 4,400 rows.

```sh
node research/mathresearch/duels.mjs 8 0 live > /tmp/iron-smoke.csv
```

The first argument is the seed count. The second is its zero-based starting offset. The third is an optional comma-separated list of the scenario names below. Omit it for all six.

| Scenario | Machine HP | Machine damage | Hero damage | Hero HP | Question |
|---|---:|---:|---:|---:|---|
| live | 1 | 1 | 1 | 1 | What happens under unmodified R4 values in this fixture? |
| bulk | 1.25 | 1 | 1 | 1 | What is the cost of an isolated endurance increase? |
| danger | 1 | 1.15 | 1 | 1 | Does increasing the cost of a missed dodge change who survives? |
| matched | 1.25 | 1.15 | 1.25 | 1.15 | Does tracking both sides equally preserve every breakpoint? |
| tempered | 1.18 | 1.08 | 1.12 | 1.06 | How does a small residual challenge change a duel? |
| focus | 1 | 1 | 1.25 on cast-only gear | 1 | What if cast contacts get a uniform boost? |

Each factor applies once to the R4 integer value with positive nearest-integer rounding and a one-point minimum. Enemy HP is set at spawn. Machine damage changes when the copy of the attack is committed. Player damage scales per **contact**, including each beat of a double. The focus experiment covers only offensive shortcut spells. An unchanged melee row in that scenario is an internal control.

### Design

- The matrix contains 15 melee items × three normal slots plus ten damaging shortcuts across five cast-only items. Each of the 55 choices faces all five machines with two policies, giving 550 cells per scenario and seed. Duplicated shortcuts are deliberate comparisons of the same spell on different equipment. They are not independent spells.
- Every trial starts a new 100-reserve duel. The seed perturbs lateral position, starting separation, initial input delay and the responses to successively numbered enemy attacks. The same seed and attack index select the same perturbations across scenarios. Simulation stops at defeat or 5,400 ticks (90 seconds). A timeout stays in the denominator.
- **Press** approaches to chosen range, then repeats one action as soon as allowed. **React** uses the same rule but attempts a lateral roll before incoming damage. It misses 20% of reads by construction, aims for 0.10–0.32 s of lead on recognized windups and cannot roll out of a committed swing. It can interrupt a pending cast to roll. Reaction data are synthetic, independent of camera or touchscreen skill.
- The fixture imports the actual move registry, hit windows, contact footprints, spell paths, stamina/roll step, enemy selection, steering, body separation and walk-clearance logic. It mirrors a subset of [game.js](../../dist/game.js) with direct action requests. Spawn positions are perturbed test inputs. The solver uses a persistent target reference. Machine speeds, Rook collider minimum, boundary, grace, polling delay and action order should be rechecked after a game update.
- It omits human aiming, lock acquisition failure, UI buffering, alternate inputs, hold/charge, links, mixing spells and melee, defensive protocols, healing, progression between rounds, display load and terrain variation. Reach thresholds for Arc, Halo and Moths are chosen bot policies. Spells get no artificial accuracy bonus. A missed contact and a missed cast request are different events.
- A comparison measures **one policy on one action**, not the ceiling of a build. An item with three well-rounded moves gets no tactical switching advantage here. No results establish a competitive win rate, acceptable encounter length, mobile performance or a true human dodge distribution.

### Reading the rows

`ticks / 60` is simulated time to **any** terminal event. Calculate winning time separately. Count losses and timeouts alongside it to avoid selecting only easy wins. `taken` is actual health lost after overkill clipping. `commits` counts started swings or released spells. `hits` counts damaging events, so hits per commit can exceed one. `spent` includes roll expenditure. `foeStarts` counts successful machine starts. `deferred` counts rejected candidate moves, which can exceed one per decision and should never be interpreted as a dodge count.

Use equal weights per tested action and opponent unless explicitly changing the target player mix. Show paired win→loss and loss→win counts. Analyze the same seed, item, action, enemy and policy on both sides. Enemy sequences diverge after timing changes, so paired inputs do not imply identical combat traces. Repeating a deterministic seed adds no information. Check sensitivity with held-out seeds and change the policy before drawing conclusions about balance.
