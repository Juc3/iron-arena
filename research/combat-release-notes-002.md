# 0.0.2 integration decisions

This record complements [the original Souls study](souls-design-study.md), [the Foundry field manual](foundry-combat-design.md), and the art, animation, combat and QA handoffs. This release does not implement the field manual’s boss, ability, multiplayer, inventory or progression proposals.

## What changed during refinement

- **Spawn in frame.** The initial edge fallback could place an enemy behind the player. Normal spawns now stay within 0.13 radians of the camera heading and at least 3.35 m away. If the wall blocks the view cone, Debug deliberately resets both participants to an open dock start. No ambient lock or sudden camera snap is applied during combat.
- **Avoid wall pins.** The machine’s movement bound subtracts its combat collider and a margin from the player boundary. Separation resolves before damage. Rook has a slightly larger combat-only collar around its forward bell housing; Practice still uses the original collision settings.
- **Make the second pattern reachable.** The machine gets time to close to its preferred short move without prematurely substituting a long one. The fallback is bounded after four seconds. Kilnback opens with its longer Fan because its weight makes a slow opening approach to Slag Stamp read like inactivity. The original study’s separate tempo and readable recovery matter more than maximizing attacks per minute.
- **Keep close exits real.** Lantern Ray’s Prism Sweep dead zone is 1.55 m, outside its 1.29 m overlap radius. HUD wording names the shape rather than claiming a specific backward step is always reachable. At commitment, a finite no-roll probe looks for an escape from the actual fixed footprint at 75% stick, after a 0.40 s reaction allowance. The probe is not a guarantee at arbitrary latency or lower input amplitudes.
- **Keep real depth where it matters.** First-person weapons initially ignored depth, which hid the Pike’s cyan inlay, flattened the shield, and overlapped the Twin Weavers’ panels. The foreground now clears only world depth and uses normal depth testing on the weapon and gauntlets. Its own light and camera keep the world free of extra shadow passes; third person does not render the foreground pass. The combat cue remains in a persistent readable HUD; the redundant bottom objective clears out in first-person duels.
- **Keep the Foundry recognizable.** Geometry, paths, and architecture are fixed. Neutral matte marks/weathered finishes and a restrained furnace pool make warm telegraphs stand out without another light or geometry batch. [Arena pass](arena-combat-readability-002.md).
- **Use one forgiving input, not a chain.** A tap in the last 120 ms of movement/attack recovery may carry into the first legal tick; older taps do not. An eligible dodge takes priority, and pause/cancel clears pending input.

## Self-audit boundaries

Simulation and model checks use the actual roster GLBs and vendored Three.js code. A 60 Hz duel advances independently from render frequency; browser entry checks cover touch events, visual cues, both views and legacy Practice. In the deterministic geometry fixtures: 331 forward starts + 101 dock fallbacks; 1,845 permitted normal/edge routes with one correctly deferred boundary case; 10 grounded foot chains; 240 first-person camera/weapon samples; and exact outline versus gameplay-shape tests across all 10 enemy moves. These are not physical-device guarantees.

An alternating warm Node benchmark (15 batches of 1,200 calls per condition; no renderer or GPU, medians) measured the old full-roster patrol routine around 124 µs/call and the new move-one fixture around 23 µs/call. The stationary/empty branch avoids repeated IK and shadow writes. These are different workload modes, not a frame-rate uplift or a comparison of equivalent five-mob combat. No device thermal or battery claims.

The next high-value test is one real iPhone session: portrait Rivet versus Rook, then landscape Survey Pike versus Trunnion, with a camera switch during Windup and one pass on a dark weather preset. Test two thumbs, full notch/home-indicator safe areas, perceived cue/impact timing and 5 minutes of sustained render pacing.
