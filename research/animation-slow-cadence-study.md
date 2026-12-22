# Steady analog walking cadence (R7 isolated)
The user wants less gliding and weightless frantic movement while retaining fast gameplay. Attempts to lengthen all forward steps at fixed player velocity were rejected: full forward foot anchor error 28.65 mm, low hip height 0.76 m vs prior0.859, failed existing gait stress. This is evidence for preserving full-speed cadence until target planning/rig geometry supports longer strides.

A narrow candidate extends step duration only when the character moves steadily forward below ~46% normalized speed, blending out as pace or urgency rises. Directional reversal, backstep, strafe and high-speed gait remain governed by existing adaptive foot scheduler. Root speed unchanged.

Exact 10-second settled GLB probes:
- .15 forward input: foot exchanges 3.6→2.7/s, step distance .1188→.1583 m; mean hip height1.050→1.046 m, minimum1.042→1.031 m; exact ankle reach.
- .4 forward input: 3.7→3.5/s, .3081→.3257 m; mean hip height1.011→1.000 m, minimum .967→.949 m. Anchor exact.
- .7 and 1.0 input exactly unchanged in these steady tracks; locked/unlocked forward trajectories unchanged.
- Full 32,400 moving handoff, 1,642 strike, six directional cadence and 18 lower quaternion stress tests pass. Maximum initial turnover and boot gap unchanged; deliberate two-boot correction count 582→578.
- 240 Standard dynamic attack+cancel prop sampled mesh and grip checks pass.
- Preserve as narrow optional refinement, not a broad locomotion speed redesign.
