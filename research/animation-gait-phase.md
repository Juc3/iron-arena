# Contact-driven upper body visual phase (R6 isolated)

## Finding
The preexisting gait increments `stride` by traveled meters × 2π/1.43, independent of the actual swing foot. This is still useful as a distance/clock channel, but with procedural foot placement it was out of phase with the active foot in about half of steady moving samples. For five 30-second moving paths, 49.7–50.6% of mid-swing samples had the wrong sign for the active leg's half-cycle. Motion is already partially contact-driven by filtered support and landing impulses; this change targets only the remaining periodic upper-body/ready pose.

## Candidate
Add an independent `contactPhase` to the fixed-step gait presentation. Use the actual swing foot's monotonically advanced `poseU` to identify its half-wave. A repeated same-side corrective step traverses its half-wave backward from the closer endpoint rather than forcing a discontinuous π correction. Preserve phase continuity with a decaying entry bias, wrapped shortest delta, cap 22 rad/s. No stage in attack, roll, hit, stamina, root or target movement is controlled by this signal. Reset on contact epoch; zero movement means phase oscillation has zero visual weight. Use contactPhase for the base grounded upper-body pose and ready carry through separate game.js consumer hooks; retain existing distance phase for compatibility with old authored callers. Actual foot anchors and supports do not change.

## Results
- Eight 30-second test tracks (walk/run/back/strafe/turn, sharp reversals, rapid 180° lock changes, start/stop) returned zero incorrect active-leg half-wave at all 7,750+ tested mid-swing points. 51 reversal and 42 rapid-lock repeated-side steps handled without a jump. Maximum fixed-step phase movement .366667 rad. Baseline was ~50% wrong in moving tracks; stationary raw distance phase does not advance.
- Standard ready comparison: identical source/model and movement except phase consumers. 11,050 frames, 17,680 grip checks, 12,555 grounded contacts, 1,040 actual sampled prop-body mesh containment checks; maximum grip 2.99e-15m and anchor 2.70e-15m. Elbow bend range 73.22–162.78°. Peak local prop tip movement 60 Hz 4.851→4.895 cm (+0.9%), 30 Hz 7.553→7.917 cm (+4.8%), 15 Hz skipped frames 10.44→12.59 cm (+20.6%, within existing gate; disclose tradeoff).
- 240 actual Standard dynamic attack/cancel hard-switch samples: grip and containment pass; peak leg quaternion jump 88.40/87.67/75.63°.
- R5 inherited foot/boot/attack/turnover audits pass in full with the changed phase consumers (same 32,400 live samples, no boot overlap, and 18-run lower IK quaternion stress). Exact authored strike samples preserve contact clocks.
- Matched runtime GLB two-angle Anvil carry render: `gait-phase-render/anvil-ready.png`; subtle intended change in upper-body posture and hand-held prop, unchanged foot placements. Not physical iPhone evidence.

## References
- Ozz foot IK sample: https://github.com/guillaumeblanc/ozz-animation/tree/master/samples/foot_ik
- Original foot locking animation research: https://www.theorangeduck.com/page/inverse-kinematics-foot-locking
- Existing Three.js r180 model-space composition: https://github.com/mrdoob/three.js/blob/r180/src/core/Object3D.js

This is an isolated experiment, not yet merged. The existing distance phase remains and the source is not copied from a game.

### Independent primary-source confirmation (2026-12-22)
- [Epic Animation Sync Groups](https://dev.epicgames.com/documentation/unreal-engine/animation-sync-groups-in-unreal-engine) supports a leader/follower arrangement and foot-contact markers even when start/stop or walk/run clip durations differ. Here actual procedural foot contact is the leader, secondary body/held-prop presentation follows.
- [Unity Technologies Phase Matching sample](https://github.com/Unity-Technologies/Unity.Animation.Samples/blob/master/UnityAnimationHDRPExamples/Assets/Scenes/Advanced/Phase%20Matching/01%20-%20Synchronize%20Motion/README.md) aligns the semantic foot contact moments across walk/jog/run. Original Iron Arena implementation uses equivalent semantic phase, not Unity code.
- [The Coalition, High Performance Animation in Gears of War 4, SIGGRAPH 2017](https://history.siggraph.org/wp-content/uploads/2022/09/2017-Talks-Bollo_High-Performance-Animation-in-Gears-of-War-4.pdf) derives runtime locomotion phase from relative foot positions and matches phase on transition. Also explains why velocity-continuous pose transitions should avoid overshoot. Our ready signal is considerably smaller and does not preserve or invent a previous animation stream.
- [Ubisoft La Forge DReCon](https://www.ubisoft.com/en-us/studio/laforge/news/VjEIwquaIyEZZSw5RZI0V/drecon-datadriven-responsive-control-of-physicsbased-characters) describes responsive procedural control with temporal coherence and worst-case randomized controller training; supports validating extreme input, not adding a machine-learning dependency to this browser prototype.
