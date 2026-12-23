# Independent merged gait/ready/roll-stow lifecycle review

Exact snapshot copied from roll specialist's merged R4B candidate, including S2y ready fit (−3 mm y), A2d Anvil, R5 lower socket articulation, R6 actual contact phase and R8 inertial release. The active strike support correction may be added later; this independent test focuses on real roll state and post-roll ready.

Unlike a static roll-pose fixture, the harness advances actual fixed-step motion and combat state, uses root motion and target-bearing changes, enters authored attack before intentional synthetic cancellation, then starts a real directional roll with each built-in variant via `motion.step`. At each roll sample and post-roll ready frame, actual full visible elbow subtree/hip/chest mesh containment, held prop mesh containment, floor and grip metrics are checked. It also verifies socket position reset on each roll, no stale dock rails or mount compression after roll, new gait generation and actual world foot anchors. A stationary raised-foot mode asserts an actual authored airborne boot before cancellation; cold mode starts rolling with gait never previously reset. The synthetic cancel is a stress fixture, not an assertion that gameplay permits every cancellation.

Standard moving Anvil and Survey: 24 real roll variant cases, 624 roll and post-ready samples, zero arm/chest, prop or floor failures. Ultra Survey stationary lifted cancellation: 12 cases, 312 samples; actual authored boot airborne in 12/12, zero failures. Maximum hand station error within 1.28e-15m, actual renewed ankle anchors within 1.03e-15m, body floor worst −2.781mm, prop floor positive. No browser or physical iPhone performance claim.

```
IRON_LIFECYCLE_WEAPON=anvil node audit-gait-roll-ready-lifecycle.mjs
IRON_LIFECYCLE_WEAPON=survey IRON_LIFECYCLE_MODE=lifted IRON_LIFECYCLE_TIER=ultra node audit-gait-roll-ready-lifecycle.mjs
IRON_LIFECYCLE_MODE=cold node audit-gait-roll-ready-lifecycle.mjs
IRON_LIFECYCLE_WEAPON=anvil IRON_LIFECYCLE_MODE=lifted IRON_LIFECYCLE_EXTRA=1 IRON_LIFECYCLE_TIER=ultra node audit-gait-roll-ready-lifecycle.mjs
```

Additional Ultra Anvil actual raised-foot interruption at 30 Hz /125% and 120 Hz /115%: 24 real variants, 588 roll/post-ready poses, airborne authored boot observed in 24/24, zero arm/chest, prop or floor failures. Exact post-reset anchor1.34e-15m and grip1.35e-15m.

Independent cold-roll sweep found a true newly introduced Aegis release-arm penetration at exact real fixed ticks, not captured by rounded keyframe grids. Right direction variant1, heading0, cold gait with phaseπ and all zero carries, visible left oxblood enamel enters torso titanium load frame at u=5/60/.68=.122549 and u=35/60/.68=.857843. Same exact snapshot with `rollArt:null` baseline had 0/26 failures, candidate 2/26. Actual prop/floor/grip remained clear. The first aggregate erroneously also iterated enemy equipment ids in ARMAMENT_ART; those fallback to the same presentation and duplicate the Aegis finding. Harness corrected to only five playable weapons. Worker notified and targeted correction pending; no claim cold sweep fully passes before new candidate.

Additional Standard Anvil actual moving/lock/pivot lifecycle at 30 Hz /125% and 120 Hz /115%: 24 variants, 588 samples, prior lower socket swivel observed in 24/24; zero arm/chest/prop/floor failures and exact refreshed anchors. Aegis cold full actual 60 Hz pose sampling (12 variants, 552 roll/post-ready samples) confirmed only the two identified exact release-arm failures, not further rounded-key differences.

## Final independent stow release candidate evidence
The initial Aegis regression prompted a torso-frame correction and a subsequent .12 rad smooth left-shoulder release-only opening in the roll specialist's exact snapshot. Cold exact failure points were independently reproduced against old and new behavior; they are resolved.

Coverage correction: the earlier lifecycle snapshot's `qa-arm-chest-full` checked direct torso mesh only; actual prop containment covered full visible body incl hips. The final supplemental test explicitly uses `qa-arm-body-full`, visible elbow subtree vs both torso and hip meshes, and reports `armScope`. Also the prior moving-attack lifecycle drew stow with base pose move0 instead of retained gait carry during roll; cold/lifted cases had exact move0. Updated final harness now passes actual retained gait carry to stow and adds true run→roll stress.

Exact newest candidate independent tests:
- All five playable weapons, Standard, 60 direction/variant cold actual fixed simulation rolls, every real 60Hz roll/post-ready pose (2,760 mesh samples) with torso+hips explicit. Zero arm/body, prop or floor failures. No stale scales/rails, lower sockets reset. Maximum grip1.35e-15m, anchors9.11e-16m, min body floor −2.78mm.
- Ultra Aegis cold actual analog direction offset +.7 rad near classification boundary, all 24 variant/cadence cases (30Hz125%,120Hz115%), every actual frame and post-ready (1,188 samples), torso+hips explicit. Zero arm/body, prop/floor; worst floor −3.37mm.
- Ultra Aegis actual full-speed lock-turn gait→roll (not manually injected pace), all 24 directional/cadence variants (30/120Hz), every real frame+post-ready1,176 samples. Prior lower socket swivel observed24/24, retained gait carry on roll commit .973523, zero actual torso+hips/prop/floor failures. Grip1.33e-15m, refreshed anchors9.93e-16m.
- Earlier heavy moving/lifted lifecycle observations used preceding candidate, may be supplemented by final snapshot. No physical iPhone FPS or full exact continuous triangle collision claim.

Optional final commands:
```
IRON_LIFECYCLE_MODE=cold IRON_LIFECYCLE_ALL_FRAMES=1 IRON_LIFECYCLE_BODY=1 node audit-gait-roll-ready-lifecycle.mjs
IRON_LIFECYCLE_WEAPON=aegis IRON_LIFECYCLE_MODE=cold IRON_LIFECYCLE_EXTRA=1 IRON_LIFECYCLE_ALL_FRAMES=1 IRON_LIFECYCLE_BODY=1 IRON_LIFECYCLE_TIER=ultra IRON_LIFECYCLE_OFFSET=.7 node audit-gait-roll-ready-lifecycle.mjs
IRON_LIFECYCLE_WEAPON=aegis IRON_LIFECYCLE_MODE=runroll IRON_LIFECYCLE_EXTRA=1 IRON_LIFECYCLE_ALL_FRAMES=1 IRON_LIFECYCLE_BODY=1 IRON_LIFECYCLE_TIER=ultra node audit-gait-roll-ready-lifecycle.mjs
```

## Conditional heavy compact-dock fallback
In this isolated alternative, Anvil and Survey revert to original upper-body/held-ready behavior (no new heavy ready support fit). Only a compact middle-roll prop dock is optionally shown. Entry/exit remain hidden exactly like old roll props, and no occupied wrist sleeves are introduced during the roll. Parent authorized isolated evaluation, not automatic publication.

Actual full-speed lock-turn gait→roll, retained carry .973523, prior lower hip swivel12/12 each:
- Anvil Standard and Ultra all12 direction/variant cases, every actual 60Hz rolling frame (480 each) torso+hips arm-body, full visible prop mesh, floor: zero failures.
- Survey Standard and Ultra same counts and all zero failures.
- Same-tier no-stow old rolling baseline and compact candidate match exact SHA256 of all actual rolling bone world matrices: `6818860ed1ce2b86914d2be13f0b21639f20fdafbc3b8b97c1ed6a912318a330` for both heavy IDs and both tiers. Fixed combat/motion state trace digests also match per weapon. No new arm solver on heavy rolls.
- Entry/exit hidden, no visible occupied wrist sleeves, latches absent while dock hidden, deterministic reset: asserted across each heavy weapon's 24 actual 30/120Hz variants, all pass.
- Explicitly skipped *post-ready* occupied-arm shell gating in this fallback because existing heavy ready behavior is inherited and already known imperfect, not a new change. Post-roll contact/scale/rail lifecycle resets still asserted. Full stow for Rivet/Weavers/Aegis is separately tested through post-ready.

Command:
```
IRON_LIFECYCLE_WEAPON=anvil IRON_LIFECYCLE_MODE=runroll IRON_LIFECYCLE_ALL_FRAMES=1 IRON_LIFECYCLE_ROLL_ONLY=1 IRON_LIFECYCLE_BODY=1 node audit-gait-roll-ready-lifecycle.mjs
```
Same for survey and optional `IRON_LIFECYCLE_TIER=ultra`; baseline add `IRON_NO_STOW=1`. Explicit hidden-edge visibility fixture add `IRON_LIFECYCLE_DOCK_ONLY=1`. Frame trace only (geometry skipped but state/body hashes retained) add `IRON_LIFECYCLE_TRACE_ONLY=1`.
