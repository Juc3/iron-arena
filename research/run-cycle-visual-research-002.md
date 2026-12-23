# Running cycle visual research and independent review — 0.0.2

Owner feedback: the previous longer-stride update still did not look like natural running. A valid contact solver alone is not an art-direction pass. The movement authority, collision disc, weapons, resource clocks and attack/roll behavior must remain unchanged.

## Evidence, not a claim of reproducing another game

- [CMU Graphics Lab Motion Capture Database](https://mocap.cs.cmu.edu/) provides source captures for all uses, with the condition that raw/converted motion data not be resold directly. [Subject 09, running](https://mocap.cs.cmu.edu/search.php?subjectnumber=9) identifies Trial 01 as a 120 Hz run. Direct CMU video and AMC URLs returned 503/timeouts in this environment. The identical attributed-format ASF/AMC data were recoverable from [Propriocept-Run's public captured-data directory](https://github.com/Dalek12/Propriocept-Run/tree/main/public/mocap/cmu) via GitHub. Source AMC 09_01.amc blob SHA `1cf1ba7ba77530747020540c5d26ca6e925ece9a`, skeleton 09.asf blob SHA `d02628e98ad142a03c4b6a537046a7772a1e8922`. The capture came from CMU, not from the repository owner's generated game. Only public reference analysis, no mocap file shipped or retargeted into Iron Arena.
- [Fukuchi, Fukuchi and Duarte, 2017, PeerJ, Table 4 and Figure 3](https://pmc.ncbi.nlm.nih.gov/articles/PMC5426356/): 28 recreational runners at 2.5, 3.5 and 4.5 m/s. At 2.5 m/s, mean same-foot stride was 1.86±.11 m, cadence 80.82±4.63 strides/min (about 162 steps/min), peak hip flexion 43.75±6.06°, peak knee flexion 93.52±10.36°. At 3.5 m/s these become 2.46±.15 m, 85.68±5.27 strides/min, 52.76±5.75° and 108.68±10.65°. This study supports increased flexion and heel recovery, not arbitrary foot spacing.
- [Hamner, Seth and Delp, 2010, Figures 1, 2 and 6](https://pmc.ncbi.nlm.nih.gov/articles/PMC2973845/): visually informative full-stride simulation snapshots, joint-angle plots and opposed arm/leg angular momentum. The reference run cycle lasts .683 s with toe-off at 40%. [Seethapathi and Srinivasan, 2019](https://pmc.ncbi.nlm.nih.gov/articles/PMC6424559/) measured treadmill running at 2.5, 2.7 and 2.9 m/s, covering Iron Arena's 2.85 m/s. Aerial running includes an unsupported phase with an approximately parabolic center-of-mass path; a foot is not planted throughout each step.
- [Cappellini et al., Motor Patterns in Human Walking and Running](https://journals.physiology.org/doi/full/10.1152/jn.00081.2006): differences between walking and running are not speed only; stance timing and load transfer differ. [Davis, Fox, Bonacci and Davis, grounded running review](https://pmc.ncbi.nlm.nih.gov/articles/PMC8323463/) also documents a non-aerial running mode in humans around 1.5–3 m/s, so a conservative grounded heavy-armor jog is a defensible styling choice. It must still show heel tuck, load/release and coordinated arm/leg drive rather than simply a long walk.
- Official media references identified for future visual comparison: [Diablo IV Official Gameplay Trailer](https://www.youtube.com/watch?v=7RdDpqCmjb4), [Moon Studios' No Rest for the Wicked Official Game Overview](https://www.youtube.com/watch?v=8CKdGPGglY8), and [GGG's POE2 developer notes](https://pathofexile2.com/community/post/683/comment/1453) on blending directional movement from skills. Actual commercial video playback was unavailable; these were not treated as watched, frame-measured running cycles, or a license to reuse their animations. The concrete measured reference is the open CMU capture and peer-reviewed human motion studies.

## Observed physical capture (CMU 09/01)

Read the complete 148-frame capture, applied ASF local bone-axis transform and AMC joint rotations in forward kinematics, and plotted the actual skeleton at frames 10, 22, 35, 47, 60, 72, 85 and 97 in side and oblique views. Analyzed one full same-side knee-recovery peak cycle (10 through 98). This is one more energetic run, not a population estimate and not the same speed or mass as our fictional armored actor. Approximate forward velocity 3.64 m/s in that cycle (3.54 over the entire capture, using ASF length scaling 0.0254/.45 m per raw unit), .733 s cycle, 164 steps/min. Pelvis vertical excursion ~.084 m, sagittal upper-arm range ~40–49°, trunk inclination about 12–18° and peak knee flexion 108° right, 116° left.

In the reconstructed frame sheet, 10/47 show early heel recovery (heel retracts up and back while opposite leg accepts the load); at 22/60 the knee drives forward under the pelvis; 35/72 show separated feet and brief airborne silhouette; 85 shows a near-extended landing pose. The elbow stays bent while the upper arm swings in counterpoint to the opposite leg. Footfall phases are visually inferred, not measured on a force plate for this dataset. The important pattern is phase order and coherent whole-body asymmetry. Do not copy the angle values literally onto the substantially heavier, differently proportioned mechanical rig.

## Diagnosis of the previous production model

Independent actual Standard GLB chain sampling used the prior Effects Lab runtime: motion.step → gait.step → hero.pose → applyGroundedArt → buildFootIK, fixed 60 Hz, straight full input and 360 recorded steady ticks after warm-up. Before, both feet were flat at every transfer, and the stance foot remained fixed while the other boot traveled around it on a protective polygonal arc. A clearance-driven lateral orbit is correct in corrective turns; applying it to all ordinary straight running looks like waddling. More stride created a reach-induced deep pelvis collapse and very bent **planted** knee at handover. The base arm swing of `-sin(contactPhase)*side*.30*move` and the support overlay's opposite `side*support*.305*move` partly canceled; yes, the model was genuinely moving its arms *less* than its base animation intended.

## Revised visual assessment

The build lead's exact final gait file was SHA-256 `c625286eccf5f455026d769a5ccf5ce7f2b9b591c4defca3c91b6b3b66e76519` at the time of the independent review. Same rig and fixed-tick method before/after, default straight, no weapon carry applied in this numerical comparison:

| Measured 60 Hz full pace | Prior | Revised |
| --- | ---: | ---: |
| Six-second recorded steps | 22 | 22 |
| Peak heel/ankle lift | .147 m | .246 m |
| Sagittal ankle range relative to root | .860 m | .848 m |
| Lateral ankle range relative to root | .139 m | .021 m |
| Free upper-arm sagittal excursion | 17.03° | 51.80° |
| Torso-head sagittal lean range | 3.96–5.13° | 4.73–6.22° |
| Lowest pelvis height | .760 m | .826 m |
| Highest pelvis height | 1.025 m | 1.035 m |
| Max planted knee flexion | 98.60° | 84.23° |
| Max swinging knee flexion | 78.47° | 83.21° |
| Unsupported phase | 0% | 0% |

The final candidate raises the recovery heel about 67%, reduces lateral slalom by 85%, restores arm drive and makes the stance less like a squat. Walk-scale .25 input stayed exactly the same in the same measured parameters. Jog-scale .55 gains arm excursion from ~8.37° to 14.86°. Peak knee flexion remains slightly larger planted than swinging; pelvic excursion .21 m is still more pronounced than the selected CMU human capture. These are welcome but incomplete visual refinements, not a claim of human-running equivalence. Faster aerial sprint structure would require a further contact scheduler design with its own handoff/collision tests. We accepted a grounded weighted jog silhouette to preserve demonstrated safety through turns, boundary, roll and attacks.

The local Chromium wrapper points to a missing executable, so no current browser screenshot or real iPhone performance was available. For visual review instead, exported actual posed GLB triangle positions via the production Node Three.js rig and projected from a side and high-oblique camera with an offline software painter. The matched frame sheet is 32 cell images (eight samples separated by four ticks for each of two viewpoints × before/after), equal root travel and pose scale. It shows that the revised heel recovers visibly under the chassis, hips no longer dip quite as deeply, the side-facing silhouette has a clear fore/aft arm swing, and the isometric view has less wide-footed shuffle. An additional matched 32-cell sheet applies the actual Sunken Crown arsenal prop and production combatPose.draw (with gait carry phase/support/load, move and forward/lateral channels). The gripping arm continues to follow its prop while the free arm now visibly participates; some prop tips crop in the fixed body-scale oblique framing. This is a geometry/silhouette contact-sheet review, not a reproduction of WebGL lighting, live weapon selection, exact triangle occlusion, or physical iPhone playback.

Further tuning rejected by build lead: increased touchdown lead beyond .065 m raised minimum hip but exceeded prior mixed-turn ankle sequence gates by 2–3 mm at 30 Hz; do not relax the already-established gate merely to claim improvement. Use full-cycle rendered comparison, not one favorable pose, and maintain honest caveats about final on-device appearance.

