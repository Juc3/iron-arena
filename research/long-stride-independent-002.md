# Independent grounded-stride review (0.0.2)

## Rationale / sources

- [Epic Pose Warping](https://dev.epicgames.com/documentation/en-us/unreal-engine/pose-warping-in-unreal-engine): stride warping is a visual correspondence between locomotion and commanded velocity, not a reason to change gameplay movement. Orientation and stride are separate problems.
- [Naughty Dog, GDC 2021, Motion Matching in The Last of Us Part II](https://media.gdcvault.com/GDC%2B2021/Motion_Matching_In_TLOU2.pdf#page=45): contact-aware foot planting and IK. [Guerrilla, GDC 2017, Player Traversal Mechanics](https://www.guerrilla-games.com/media/News/Files/GDC2017_VanGrinsven_PlayerTraversalMechanics.pdf#page=30): coordinated foot placement, two-bone solving and pelvis response.
- [Blizzard Diablo IV sound design update](https://news.blizzard.com/en-us/article/23731236/diablo-iv-quarterly-updateoctober-2021): deliberate rhythm and environmental contact are central to grounded movement. [Blizzard gameplay guide](https://news.blizzard.com/en-us/article/23935223/your-guide-to-diablo-ivs-gameplay) and [Supergiant Hades II](https://www.supergiantgames.com/games/hades-ii/) illustrate distinct readable combat silhouettes in isometric action. [Moon Studios No Rest for the Wicked developer patch notes](https://forum.norestforthewicked.com/t/patch-notes-the-crucible/13051) distinguish walking/jogging/running and analog input. [Path of Exile 2 developer changes](https://pathofexile2.com/community/post/683/comment/1453) distinguish turning and movement from the action state.
- These sources inform authoring, cadence, contact and input design. Commercial game animation files were not extracted, and no exact commercial stride length or measured video footage equivalence is claimed.

## Baseline and candidate testing

The core problem was a full-forward capsule moving 2.85 m/s while the feet landed about every 11 simulation ticks. The visible leg separation was limited despite the character covering normal gameplay ground. An initial candidate increased forward-only swing duration and predictive landing distance, without changing the motion authority. The original rig, planted ankle targets and shoe clearance were preserved. Reversals matter: first candidate's generous forward spacing was rejected for overreaching during a full-speed locked direction reversal, despite passing steady and ordinary starts/stops.

Independent audit `audit-long-stride-independent.mjs` loads actual Standard and Ultra GLBs and runs the production Three.js rig and two-bone solver. It replays seven directions/speeds at 30/60/90/120 Hz and 100/115/125% game tempos (168 steady cases); 24 assorted starts/stops, lock yaw and unlocked turns; and 24 concentrated uninterrupted locked reversals. Measurements include gameplay state, stride length, fixed-step landing cadence, projected ankle separation at 390×844 CSS pixels, world target drift, ankle reach, boot separation and per-presentation ankle displacement. Baseline comparison comes from the preceding committed gait source, not a synthetic walk cycle.

An actual Chrome WebGL test fixture rendered eight old/new Standard GLB paired poses at equal root position with the same isometric camera. Images enlarged phone projection for inspection; at equal traveled distance 8.72m a candidate step shows 30.7px ankle gap versus 9.8px for the previous animation, with ordinary narrower phases between steps in both variants. The initial candidate was visually a longer gait, not a larger model. This fixture is not a full gameplay test or benchmark; subsequent reversal adjustments require independent numerical verification. No physical iPhone testing or claim of universal frame rate.

Baseline measured full-forward 0.5225 m per support exchange and 5.455 support exchanges/s (100% sim tempo), with maximum projected ankle gap 25.08 CSS px. Slow .5m/s: .1417m; 1.5m/s walk: .375m; backward full input: .4275m; lateral full input: .475m. Reversal-only baseline maximum target reach .69154m and exact IK to machine precision. Low presentation rates are not interchangeable with 60Hz fixed physics: at 30Hz/125%, the baseline max consecutive rendered ankle travel is .47105m, while at 120Hz it is .18106m. The independent reversal gate requires root-target reach below .70m, 3D ankle reach error below 5mm, no planted slip or sole envelope overlap, and per-presentation-step displacement within 4cm of that same cadence/tempo baseline (less than one full-speed 60Hz body-travel tick). This is an engineering guard, not proof that every rapid turn is visually smooth.

Second candidate, SHA256 `665f184d344b09cc6a24477b3353e829a002809d14bb812c7fdce0f00dffa971`: the 216 tested cases passed the explicit gates; baseline and candidate have equal root displacement, heading, state ticks, and resource level. Full forward support distance .5225→.665m (+27.3%); cadence 5.455→4.286/s; phone projection peak ankle gap 25.08→29.66px. Slow .142→.167m; walk .375→.45m; forward diagonal .475→.5225m; both lateral strafes and backpedal unchanged. Sustained abrupt reversal root reach .69154→.65528m, 3D IK error under 4.6e−15m, zero planted slip, and 120Hz presentation increment .18106→.18033m. At 30Hz/125%, increment .47105→.50545m. Ordinary mixed abrupt steering/stop stress shows a caveat: maximum consecutive presented ankle travel .483→.673m (30Hz), or .176→.243m (120Hz); maximum joint increment falls 110.2→90.6 degrees, and world contact remains exact. Because of this mixed-stress increase, the second candidate cannot be described as smoother across every maneuver. Further tuning requested.

Larger-stride prototypes cap2/cap3 both produced .760m full-forward landings and a 32.54px projected ankle gap. Constrained corrective foot travel fixed the previous mixed stress spike (peak 120Hz .178/.176m, versus entering candidate .243m). Both passed independent target/IK tests, but the implementation lead's separate long unlocked walk mesh-envelope test detected five clearance regressions, so they were rejected. The broader physical reach gate (.78m) may be used for the next candidate only with exact ankle contact and actual mesh-clearance evidence, not simply because the target has moved.

## Final runtime and analog walk/jog/run

Final verified gait SHA256 `9c01d5a2927736dbbfc91900f236197038949d6f1289e9a52d23605bb5050f59`. The boundary-aware forward stride attenuates near the perimeter, and correction-path speed is bounded. The 264 independent gait scenarios include 48 held/tangent perimeter replays beyond the original 216. These caught a transient .273m ankle IK error while turning along the wall in an earlier intermediate candidate: the final max perimeter error is only 7.32e−15m, with no plant movement. The old gait baseline paired with the new 200-stamina runtime has identical root travel/heading/ticks/reserve and perimeter endpoints; the gait does not change stamina capacity or locomotion physics.

| Measured at 60Hz/115%, actual rig | Old median step | Final median | Final cadence/s (sim) |
|---|---:|---:|---:|
| Slow .5m/s | .142m | .167m | 3.00 |
| Walk 1.5m/s | .375m | .500m | 3.00 |
| Run 2.85m/s | .523m | .760m | 3.75 |
| Forward diagonal | .475m | .570m | 5.00 |
| Lock strafe each side | .475m | .475m | 6.00 |
| Backpedal | .428m | .428m | 6.67 |

Forward stride gains 45.5% over the original and 14.3% over the intermediate .665m candidate. At 390×844 projection peak ankle gap increases 25.08→32.54px; shared model and camera are unchanged. The lower running pelvis (sampled low .859→.760m) supplies physical reach to flexion, rather than stretching meshes. At full speed peak world ankle lift increases .123→.147m. Sustained abrupt direction max target reach increases .692→.737m but remains within the previously tested .78m envelope; actual 3D IK stays under 4e−15m and plants remain fixed. Mixed abrupt start/turn maximum presentation displacement .483→.495m at low refresh; max joint increment 110.2→89.1 degrees. The final candidate avoids the prior .673m low-rate spike, but no claim of universal directional smoothing is made.

For analog movement, `audit-analog-gait-independent.mjs` uses the exact production radial stick transform (13% deadzone), isometric axes, motion physics and actual GLB rig. 26 held joystick samples across Standard/Ultra and two continuous up/down/stop ramps passed. Current gameplay speed follows 2.85m/s × clamped radial gain, not arbitrary animation mode multipliers. Walk/jog/run art blends use filtered observed movement, overlap smoothly and never depend on thumb intention alone. Measured values:

| Joystick radius | World speed | Body travel/step | Dominant locomotion |
|---|---:|---:|---|
| ≤.13 | 0 | 0 | idle, no foot landings |
| .30 | .557m/s | .176m | walk 100% |
| .55 | 1.376m/s | .459m | jog 84% |
| .65 | 1.703m/s | .568m | jog 100% |
| .85 | 2.359m/s | .708m | run 83% |
| 1.0 | 2.85m/s | .760m | run 100% |

Both models pass; gradual radius ramp max per-fixed-tick blend change .02660 and actual physical ankle max .13253m, largest joint angular increment .2580rad (14.8°), exact IK under 4e−15m. A hard wall stop causes a larger .34537 coefficient change on the slower presentation carrier, compared to .722 in an earlier prototype; actual measured joints remain bounded and blocked repeated steps are zero after settling. This is numerical/Chrome verification, not physical iPhone performance evidence.

Final SHA fixture rerendered in Chrome WebGL with the same authored Standard GLB, game-speed root travel, and camera. Eight equal-root-displacement pairs rendered; the final stride's frame at z=9.29m visibly separates legs to 32.4px versus 17.4px at that same root position before the change. At another position z=8.91m the narrower phase is 8.9px versus 17.0px before, as expected from a changing gait phase. Relative to original, this is genuinely wider motion, not a scale change or uniform offset. The fixture uses simple lighting and not the live game UI; no physical phone/frame-rate claim.
