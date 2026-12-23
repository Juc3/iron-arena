# Gait R5: articulating lower carriage (isolated candidate)

## Why
R4 kept the boots separate and on their world-space targets through sharp lock turns, but upper leg volumes sometimes crossed while the target-facing chassis turned. At 60 Hz the prior conservative cross-leg OBB probe measured 1,889 reversal, 40 circle, 274 turning-lock-strafe, 2,656 rapid 180° target-switch, and 3 start-stop crossing pairs over 720 frames each. Ordinary walk: zero. Knee world travel on stationary 180° target switches reached 0.462 m per simulation sample.

## Evidence and implementation
- Ozz animation foot and two-link IK samples, https://github.com/guillaumeblanc/ozz-animation/tree/master/samples/foot_ik and https://github.com/guillaumeblanc/ozz-animation/tree/master/samples/two_bone_ik. Existing model-space solve retained after authored pose.
- Three.js r180 core Object3D, https://github.com/mrdoob/three.js/blob/r180/src/core/Object3D.js. Keep prior narrow matrix updates.
- New periodic lower heading is derived from actual left/right world anchor bearing and urgency. It eases lower orientation on ordinary gait and follows feet more closely on sharp target changes.
- The first experimental whole-hip rotation was **rejected**: even with upper torso world orientation preserved, the changed external hip shell caused sampled Anvil Upper cancellation prop vertices to enter bronze hip terminals. R4 passed identical case.
- Revised candidate swivels just the actual thigh sockets in the original rigid hip shell, uses the lower heading for thigh orientation and knee bend plane, and restores authored sockets whenever a fresh base pose or roll is composed.
- Raw socket swivel was **rejected** for a 27.8 mm nearest-vertex gap on the hip/thigh junction. Confining the socket travel to the authored chassis depth (z coordinate × .68) and seating raised by a maximum 23 mm reduced this. These are art-space dimensions measured against existing GLB, not physical simulation constants.
- 240 dynamic Standard mesh/hand cases cover all 15 attacks, full and canceled, moving root, abrupt target changes, 125% simulation tempo and 30 Hz presentation. No sampled prop-body containment failure, maximum grip error 8.18e-16 m. Peak leg joint world quaternion jump 88.63° thigh, 87.93° knee, 75.63° ankle in this deliberately adversarial sequence. The shoulder/torso orientation is unchanged.
- 18 gait runs, 30/60/120 Hz observations, six paths, 12 s each, zero joint rotations >90°. Rapid stationary target-switch knee travel 0.116 m at 60 Hz (75% reduction). Conservative remaining cross-leg OBB observations seven >3 mm events in moving reversals/lock-strafe, duplicated at 120 Hz; worst 5.45 mm. This is **not** exact watertight mesh collision. Normal walk remains zero.
- 800 actual mesh nearest-vertex junction observations over five movement patterns: mean 3.056→2.921 mm; worst 8.917→9.961 mm. Gate 12 mm. This is a conservative vertex-proximity proxy, not exact surface-distance or connectivity proof. Visual comparison shows attached leg articulation at tested rapid-turn pose from two angles.
- Original gait gates remain passing (32,400 moving attack-turnover samples with 7.26 mm minimum conservative boot clearance, no overlap, exact reachable anchors, plus 1,642 Standard/Ultra strike poses and floor samples). R4 extreme two-boot shuffle still exists (24 frames/0.8 s worst, adversarial 30 Hz), not changed by R5.
- Existing dodge rig and hero-linkage audits pass. Explicit roll/base pose immediately after rapid pivot restores both authored sockets exactly.
- No added draw batches, texture bytes or changed attack clocks. Not physical iPhone validation.

## Tests
```
node audit-gait-performance.mjs
node audit-pelvis-turn.mjs
node audit-gait-weapon-turn.mjs
IRON_GAIT_TIER=ultra node audit-gait-weapon-turn.mjs
node audit-hip-junction.mjs
node audit-forge-dodge-rig.mjs
node audit-hero-linkages.mjs
QUICK_RENDER=1 PLAYWRIGHT_ROOT=<playwright> BROWSER_BINARY=<headless chromium> node audit-yaw-render.mjs <R4 checkout> <output dir> rapid-lock-turn
```

All source references describe original animation and runtime engine behavior only. No copied movements, proprietary models, or real-world weapon instructions.
