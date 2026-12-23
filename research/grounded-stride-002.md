# Purposeful grounded locomotion · Effects Lab 0.0.2

Owner feedback: the character did not cover enough distance per step, making its legs look unnatural from the isometric view. Do not increase movement speed to disguise the gait, replace authored rig geometry, invent root motion or copy a commercial animation.

## Reference study

- [Blizzard's Diablo IV June 2021 update](https://news.blizzard.com/en-us/article/23665024/diablo-iv-quarterly-updatejune-2021) treats readable silhouettes and grounded characters as essential to its overhead camera. Its [October 2021 update](https://news.blizzard.com/en-us/article/23731236/diablo-iv-quarterly-updateoctober-2021) describes the cadence of footsteps as part of making creatures feel attached to the world. That favors visible alternation and a deliberate plant, not extra jitter at high input.
- [Moon Studios' No Rest for the Wicked recap](https://norestforthewicked.com/news/wicked-inside-recap) describes movement, timing, spacing and weight as coordinated with animation. Keep quick defensive transitions distinct from purposeful forward motion rather than stretching every direction equally.
- [Grinding Gear Games' PoE2 Full Release update](https://pathofexile2.com/community/post/683/comment/1453) describes blending some movement/heading transitions out of skills instead of abrupt end-of-animation snapping. Retain short corrective support transfers and existing stance/roll handoffs.
- [Supergiant Hades Chaos update](https://www.supergiantgames.com/blog/hades-the-chaos-update-is-now-available/) describes iterative refinement of protagonist animation frames to fit its game view. This is a visual reference direction, not evidence of their proprietary gait timings or algorithm.
- [Epic's Stride Warping](https://dev.epicgames.com/documentation/unreal-engine/pose-warping-in-unreal-engine) matches foot spacing to the capsule's movement speed; [Lyra animation](https://dev.epicgames.com/documentation/unreal-engine/animation-in-lyra-sample-game-in-unreal-engine) separates start/stop distance matching and steady-state stride warping. The existing Iron Arena ground-anchor implementation can express the same principle without a new engine.
- [Guerrilla player traversal presentation](https://www.guerrilla-games.com/media/News/Files/GDC2017_VanGrinsven_PlayerTraversalMechanics.pdf) discusses foot-contact phases and two-bone leg IK with pelvis adjustment; previous project gait audits already enforce fixed world contact anchors and real boot separation. Reuse those invariants.

These are developer references and technical principles. No frame-by-frame commercial game footage was measured or motion data imported. All actual comparison measurements below use the original Iron Arena model and scheduler.

## Root cause and candidate

At full speed (2.85 model units/s), the old forward swing lasted about .18 s. Root traveled .5225 per alternating land; the forward placement cap .49 meant the next foot often landed beside the chassis. The result was roughly 5.45 footfalls/s. Lengthening time alone previously caused reach gaps and unnecessary crouch (see the rejected wider-cadence trial in [animation gait final review](animation-gait-final-review.md)).

Search hundreds of offline scheduler parameter combinations for longer stable-forward swing duration, predicted landing lead, and support urgency. Select the bounded case that retains actual mesh/IK reach. Stable near-forward travel gets up to 48% longer swing, scaled by actual speed. Predict placement from the root's travel during that swing plus modest extra lead, capped .85 in free space; reduce this immediately as turns/reversals/acceleration raise agility. A decaying direction-change history shortens excessively long supports after actual turns, without changing acceleration-only handoffs. Near the circular boundary, longer prediction fades smoothly across .8m, reverting to the previous short rhythm within 1.3m of the edge; available travel limits forward placement so a blocked root does not leave the swing foot out of reach. Longer corrective arcs have a speed-aware minimum duration for a safer yaw-flip. Existing lateral/backward rhythm and abrupt corrective, support separation, ankle rocker, retarget and roll logic stay intact. No root/gameplay clock changes. During an active swing, duration only shortens when needed; it never stretches a previously committed step. The larger actual fore-aft contact spread creates longer visible knee/leg travel without artificial limb lengthening.

## Measured before/after

Fixed 60 Hz underlying sim, constant tracks after warmup; values are game units, not a claim of other titles' gait settings.

| Forward pace | Old root meters / footfall | Revised | Change |
|---|---:|---:|---:|
| 0.50 | .142 | .167 | +18% |
| 1.40 | .350 | .467 | +33% |
| 2.00 | .433 | .667 | +54% |
| 2.85 | .523 | .760 | +45% |

At full speed the cadence falls from 5.45 to 3.75 footfalls/s while the root speed stays 2.85; the same-foot stride grows from 1.045 to 1.520. Median full-speed landing now leads the root by .122. Lateral and reverse cadence retain .475 and .4275 meters/footfall respectively. Standard and Ultra give the same timing and contact geometry.

Focused `audit-grounded-stride.mjs` verifies actual ankle world positions, 23,028,480 actual boot vertices, exactly stationary plant anchors, nonpenetrating floor, and 1,200 unchanged input/motion/roll/stamina simulation ticks. Actual median pelvis height at full speed was .969→.940, with minimum .859→.760 in the full-run model (IK limits maintain floor contact; not a permanent crouch) (a momentary deeper support transfer, not persistent crouch). Existing `locomotion-audit.mjs` and `audit-gait-performance.mjs` passed: six direction cases plus 32,400 actual live attack/cancel/turnover samples, zero conservative boot-volume overlaps, max root-foot IK error essentially floating-point in those fixtures, prior 30 Hz handoff thresholds unchanged. Independent 390×844 projection showed maximum full-speed ankle spread 25.08→32.54px; that's original-model projection, not a physical phone capture.

Rejected attempts are part of the design: the first .713m prototype measured .871m reach and 27mm ankle error during reversal; early .665m candidate had .243m fixed-tick ankle increment in mixed yaw changes versus .176m original. The .760m free-space candidate initially missed the ankle target by up to 84mm at the arena boundary; fixing direct approach alone still failed tangential travel by 273mm. The final approach fades longer stride before reaching the curved wall while retaining forward stride in free space. Full actual prior stress, 18 tier/tempo/cadence locked scenarios and independent 264 scenarios (including 48 held/tangent perimeter cases) pass, with exact planted targets/no slide, maximum root-to-foot reach .737m in the tested reversal/perimeter cases, 3D IK error <8e-15m. Low-rate grouped frame ankle displacement can remain modestly larger than baseline; 120 Hz fixed-tick mixed displacement stays near its original value. This is not a claim of perfect every possible input.

No claim of actual physical iPhone feel, exact continuous mesh nonintersection, or commercial animation equivalence. The existing synthetic mixed-life stress baseline includes noted rare unreachable poses; do not overstate every possible input case. Longer ordinary forward stride is the targeted improvement; defensive strafing remains intentionally quicker and shorter.

## Analog walk → jog → run

Latest owner request: locomotion should visibly progress as the analog stick approaches its edge. Existing movement physics already scales velocity continuously by analog magnitude; gameplay speed, reserve and tempo are not changed here. locomotionBlend derives overlapping smoothstep walk/jog/run weights from observed normalized travel speed. Walk is full at 25% post-dead-zone input, jog full at 55%, run full at 95%. The existing carryPace filter gives smooth body transitions; a high-pace forward plant receives modestly greater actual lift (24mm maximum additional run lift), plus grounded torso and shoulder counter-motion with the same contact phase. Strafes/reversals and near-wall corrective steps use the original lower lift, while still allowing normal movement input. An abrupt wall stop blends out promptly; no running in place with a held stick. Weapon grip and action pose solving remain downstream.

audit-locomotion-blend.mjs verifies both actual GLB tiers across the three analog stations, an accelerating thumb ramp and a held blocked joystick. It checks continuous weight normalization, no threshold jump, unchanged simulation state, longer step spans and lift, actual 3D ankle contact and planted drift. At each settled analog station:

| Stick magnitude after dead zone | Observed speed (m/s) | Root travel per step (m) | Peak actual foot lift (m) | Pose |
|---|---:|---:|---:|---|
| 25% | .7125 | .2256 | .0715 | Walk |
| 55% | 1.5675 | .5225 | .1021 | Jog |
| 95% | 2.7075 | .7671 | .1410 | Run |

Independent actual joystick mapping, before the radial dead zone, yields 100% walk at .30 stick, 84% jog at .55, 100% jog at .65, 83% run at .85 and 100% run at full stick. Physical pose audit on ramp up/down: highest ankle displacement .133m per fixed step, joint change 14.8°, exact IK; no blocked footsteps.

No extra simulation ticks or frame cadence clock. Run is an animation blend, not a sprint-speed gameplay change. Physical iPhone validation remains separate.
