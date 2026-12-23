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

The first argument is the seed count. The second is its zero-based starting offset. The third is an optional comma-separated list of the scenario names below. Omit it for all six. The optional fourth argument, ‘cast’, replaces the normal loadout matrix with every offensive Cast choice on every focus. It tests each choice in isolation, with a 2.35 approach threshold for Waltz.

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

## Reproduction for Adeep

The full test is deliberately slow. Start with one or two paired seeds. Only run the larger batches for a deliberate tuning pass. These commands write temporary CSVs away from the game.

```sh
cd research/mathresearch
node duels.mjs 2 0 > /tmp/iron-check.csv
python summarize.py /tmp/iron-check.csv > /tmp/iron-check-summary.csv
```

For the main study the first 512 seed indices are the discovery set. The next 128 indices are a consistency check on these same synthetic policies. An independent device test is still needed. Separate input files bound memory in the aggregator.

```sh
cd research/mathresearch  # start from the repo root
work=$(mktemp -d)
for i in 0 64 128 192 256 320 384 448 512 576
do
  node duels.mjs 64 "$i" > "$work/$i.csv" || exit 1
done
python summarize.py "$work"/{0,64,128,192,256,320,384,448}.csv > "$work/discovery.csv"
python summarize.py "$work"/{512,576}.csv > "$work/holdout.csv"
```

Use Bash for the brace expansion above. The aggregator expects all six scenarios in the default order and disjoint seed blocks. A single-scenario smoke run is for direct inspection only. Its summary tables overlap by design. Filter by **one scope** before summing. The role rows cover all observations, enemy rows subdivide each role by opponent, action rows subdivide by button or spell and item-action rows resolve duplicates. The main stored tables retain the role, enemy and action rows. The command also regenerates the detailed item-action rows. The [item snapshot](items.csv) keeps the discovery rows where scenario is live and scope is item-action.

### Cast selection and distance sensitivity

```sh
cd research/mathresearch  # start from the repo root
work=$(mktemp -d)
node duels.mjs 128 0 live,bulk,focus cast > "$work/cast.csv"
python summarize.py --cast "$work/cast.csv" > "$work/cast-summary.csv"
for mode in close kite wall runway line
do
  node duels.mjs 128 0 live,bulk "$mode" > "$work/$mode.csv" || exit 1
done
python position.py "$work"/{cast,close,kite,wall,runway,line}.csv > "$work/position.csv"
```

All Cast rows use all four offensive options with each of the five foci. The same spell can appear in multiple equipment records. The movement study uses only Glass Choir, with the same 128 seed indices in each case. Its reference rows are taken from the Cast study. Unless stated otherwise, the hero begins near center, the target starts at a 3.35–4.70 forward offset, and the hero has a lateral offset up to 0.8.

| Movement | Intervention |
|---|---|
| cast | Approach to the spell's attempt threshold minus 0.12, then hold position unless evading. |
| close | Keep approaching to 2.23 for all four spells without delaying their original cast eligibility. Waltz is an unchanged control. |
| kite | Same aim and attempt rule as cast. Retreat when closer than the stop distance minus 0.45. |
| wall | Use the kite rule after shifting both starts by −16 on the z axis. Only about 1.37 units remain behind the hero. |
| runway | Use the kite rule after shifting both starts by +8 on the z axis. More retreat space remains behind the hero. |
| line | Repeat wall with zero sideways offset. Both actors start on the same radial line. |

The fixture does not navigate around the wall. It follows a straight retreat direction and existing circle constraints. The automatic targeting assumption is generous. These settings isolate a test policy and starting geometry. They do not represent a complete match AI or prove that a human can reproduce the results. Tables report nearest-rank winning percentiles and a mean time change restricted to pairs that won on both sides. Empty cells indicate no qualifying wins.

For the compact [Cast table](cast.csv), preserve the header and all rows with a scope other than item-action from the Cast summary. All CSVs use the game's IDs. The label sparks means Arc Moths. When checking scenario effects, compare each row to the matching live row, and when checking [position](position.csv) compare each movement to the cast movement in that same scenario. For the line versus wall test, use their respective row totals directly.
