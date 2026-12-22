# Iron Arena animation megaswarm: independent research/QA summary

Scope: original fictional game animation, real Three.js r180 and original Blender-authored roster. Two-hour investigation with independent critique, explicit rejection of regressions, source evidence and durable follow-up plan. No real-device performance claim, no proprietary game assets, no unsupported engine/ML claims.

## Exact final candidate

Independent SHA-256 map and lead manifest agree for all 111 runtime files of the final conservative Aegis dock-only candidate. Independent map digest 3726eae00f35c93862ff593f59c19e3bf6d8f07de69574e74b4383c66ca23ab6; lead digest 5de9b6e032b28885cf171b607fc3521acf398520a0c6e11b7be9568157af13b9 (different manifest serialization). This supersedes the earlier pre-fallback snapshot. All 23 original roster assets remain byte-identical; no physics/damage/move timing, gameplay controls, new graphics style, roster or arena replacement attributed to this animation pass.

Final attack-only fixed-tempo controlled actual-rig fixture: 945 rows per tier, 1,890 total. All original hit-tick arrays identical; both tiers and prior pre-fallback attack rows match at recorded six-decimal precision. 35 original base/linked/charged actions, variants, 100/115/125% tempo, render sampling30/60/120Hz, fixed60 authority, stationary scenario with actual rig, correct stance and authoritative footwork. This is not every possible live-play movement.

| Independent metric | Original | Final |
|---|---:|---:|
| Overall worst joint angular step | 2.853rad | 2.046rad (−28.3%) |
| Variant0 mean per-case worst joint angular step | .903rad | .693rad (−23.3%) |
| Overall worst elbow position step | .626m | .567m |
| Overall worst prop tip step | 1.578m | 1.201m |
| Overall worst phase-join angular step | 2.853rad | 1.557rad |
| Occupied grip station error | numerical zero | numerical zero |
| Max grounded support slip | .977mm | .977mm |
| Original authoritative hit tick arrays | baseline | identical all cases |

These are worst and mean metrics, not universal smoothing: of 945 Standard rows, 523 per-case joint worst maxima improved while 422 increased (>1e−6); 29 increased more than .1rad. The newer expressive Anvil and Aegis visual articulation increases some families' metrics. Most extreme global jumps reduced. Earlier controlled v1 clock data had a footwork-authority mismatch; retained but explicitly superseded by corrected fixture.

## Browser, visual and enemy evidence

- Actual final Linux WPE WebKit 26.5, 390×844 device-profile viewport, software GPU: initial game load, joystick, vertical Camera drag zoom100→130, tap-to-lock Bell Rook, confirmed two-hit Sweep→Return, actual protocol cast, cold real touchscreen roll button in Rivet/Anvil/Aegis. Pre/first/transfer/mid/post composite captures, no page/HTTP errors; shader/program counts stable within each roll. Rivet first-use GPU geometry upload count +3 (108→111), not proof of leaked geometry or actual iPhone startup time. Anvil/Aegis hide original prop at entry and use compact dock only in middle. Restore original held scale/grips, no new gameplay roll behavior.
- Original invalidated/disputed Aegis entry seed holdout retested independently with final conservative fallback at exact tick1527, 1,528 total ticks: Standard/Ultra strict pairs[]; no known new pair from that witness. Original old positive strongly contradicted by exact connected-component winding, but fallback remains conservatively retained.
- All15 studio moves reviewed at native temporal sampling, 302 complete frames across final/pre-fallback exact attack-equivalent snapshots at115%; sword24fps and other families15fps. Matched stage RGB-based separation improved +7–14% between same-family moves, adjacent-frame changed pixels +13–21%. Actual earlier phone-scale R3 screenshots exhibited more modest .4–3.3% separation improvement. These are pixel metrics, not a complete perception or hardware FPS benchmark. Survey/Weavers still relatively similar at small isometric scale.
- Enemy combined independent all-five geometry stress 120 cases/tier, 13,152 frames each and ~708.5 million actual transformed vertex evaluations. Ray visible floor minimum +.12m, Rook hinge speed reduced with prep transfer, zero authoritative root/non-signature planted support change. Same enemy source hashes as final. Existing 10 original signature phases retained, no expanded enemy gameplay attack count.
- Offline Blender actual final-relevant Shear export verifies 50 frames ×143 nodes, max transform error <1µm, exact hit frame markers. Editable review route, not baked-only game replacement.

## Adopted visual/runtime outcomes

Phase-staggered full-body preparation/recovery and stance balance; selective active body accent inside reach; family-specific free-arm counter-motion and travel carries; deterministic motion variants rather than per-frame RNG; confirm-gated follow-up joins; direction-aware planted gait, leg socket and boot clearance; contact-marked upper-body sync; safer cold roll prop compression/dock; bounded cast/charge/hit visuals and optional authored trails; activated non-contact high-refresh visual interpolation only inside tested phase boundaries; Shear/Cleave and other selected local elbow-pole/pose corrections; distinct enemy hinge/fin improvements.

Adopted changes were separately gated in immutable checkpoints and independently rechecked against combined freeze. No new attack gameplay timing or weapon type. No unsupported machine learning, no physical mass/rigid-body collision simulation claim.

## Rejected or deferred deliberately

- Direct baked-only mixer replacement: measured grip drift up to .568m; keep exact constrained runtime solve.
- Generic elbow-pole hemispheres, wider active body motion, aggressive two-hand refits and Cross alternatives: actual Standard/Ultra surface or material-pair regressions, including genuine one-vertex penetration. Do not ship or imply all armor clipping solved.
- Arm IK transform cache: 87.5% fewer ancestor visits but no reliable CPU improvement, isolated median CPU worsened ~19%; retain simpler exact original getters.
- All-frame sub-tick prediction: regressed some peaks and phase seams; only bounded fast non-contact path retained.
- Aegis held-roll transfer reverted to old hidden entry + middle dock on postfreeze strict holdout; evidence suggests previous parity false positive but conservative gate retained.
- Model generation, automatic rigging, HY-Motion/ML, engine conversion, complete true ray tracing, new unrelated shader stacks: useful research/optional future workflow, not shipped dependencies.
- No blanket geometry or pose clearance claim: unresolved preexisting Cross cuff/base-metal and occupied two-hand forearm/chest overlaps, especially Anvil/Survey and some paired paths. Strict novel-pair gate rejected alternatives even where total overlap decreased.

## Future evidence-driven work

1. New original Blender clavicle/chest/waist collar and separated wrist actuators. Exact final reach analysis 7,512 occupied active samples/tier: Survey support all744 below30mm slack; outward4cm carrier shift zero feasible Survey support and 5,031/7,512 overall; forward2/4/6cm mathematically feasible all7,512 with worst remaining slack11.7/23.0/32.6mm and no lower-distance clamp violation. Reach-only, not mesh clearance. Build and validate art/continuous constraints around forward/diagonal travel.
2. Replace test-only whole-material odd/even parity with explicit component solid/cavity/open semantics, cached component BVHs, multiple ray/solid-angle adjudication and nearest-surface uncertainty. Actual old Aegis witness outside every component AABB by12.65cm / winding≈0; rejected Cross Ultra witness winding≈1 and matching closed Standard component exactly1. Synthetic geometry demonstrates 280 overlapping-solid misses from whole parity and343 cavity errors from naïve union; explicit composition + winding zero errors across24,339 points. Actual closed titanium shell controlled 6000 points, component-local original-tolerance ray reduces discrepancies to eight all within1mm, tighter numeric component rays matched exact winding all6k. Not gameplay penetration statistics.
3. Topology-clean exact2× conforming Ultra offline asset prototype: face-dual matching proven all 299 islands of original Praetor while preserving surface/attributes constraints; transition specialist superior shape/end-point filtering across roster. Keep deployed original assets untouched until separate review, especially intentional open surfaces and geometry quality. Conforming means topology consistency, not more silhouette detail.
4. Motion review native 24/30fps and actual game default/max zoom, landscape and physical iPhone frame/thermal/GPU inspection. User visual judgement remains decisive.
5. Existing source ledger, original motion briefs for all15 actions, test scripts, hashes and compact measurements retained for next event.

## Reproducible records

- animation-megaswarm.md (detailed successive research and rejected approaches)
- future-rig-plan.md and strike-next-authoring-plan.md (next practical design)
- final-aegis-dock-source-hashes.json, final-aegis-dock-webkit-result.json, final-aegis-dock-independent-holdout.json, final-aegis-dock-temporal-rerun.json
- final-corrected-temporal-summary.json and audit-fixed-tempo-motion-clock.mjs
- audit-webkit-game-smoke.mjs and visual-qa/webkit-final-aegis-dock/ (actual compatibility captures)
- native-studio-independent-summary.json, actual-game-r3-crop-summary.json, enemy-r5-combined-summary.json, blender-shear-r4bfinal-summary.json
- cross-strict-rejection-summary.json, component-winding-adjudication.json, audit-component-winding-witness.py
- component-union-synthetic-result.json, actual-material-union-result.json, actual-material-union-multiray-result.json and corresponding tests
- conforming-ultra-research-summary.json and read-only feasibility scripts
- clavicle-reach-feasibility-standard.json / clavicle-reach-feasibility-ultra.json / audit-clavicle-reach-feasibility.mjs

Source reference links and repository decision triage are in the detailed ledger and future-rig-plan; sample counts are scopes of individual tests, not aggregate unique gameplay scenarios. Public deployment/version and dashboard updates are separate release decisions.

Post-freeze exact occupied-arm cross-check: final 428 coarse Standard samples zero free-arm intersections,224 occupied affected rows,2,452 pair occurrences and284,365 contained vertex samples. Historical prepared-R4B raw is not the same immutable snapshot. Focused exact R4B-final vs Aegis-dock final 36 Anvil windup frames are all bit-identical with both old whole-material parity (42,496 contained samples) and independent closed-component union (43,458 samples; same367 pair identities and free0), including per-frame counts. This is reproducible in final-occupied-component-comparison.json. Existing occupied penetration remains unsolved; the historical +19 is not an exact snapshot regression.

Extended full exact 428 coarse Standard samples against immutable R4B-final and final Aegis dock-only: entire legacy sampled-overlap JSON bit-identical, 224 occupied affected rows /2,452 frame-material pair occurrences /284,365 sampled vertices /0 free-arm affected. Historical prepared-R4B provenance mismatch fully resolved. This is an unchanged-overlap result, not a claim of zero occupied penetration.

Transition specialist all-six topology extension (offline): exact current Standard144,440→288,880 faces across212 material slots; all conforming options preserve20 physical open loops. Uniform shared-edge matching valid, but quality tradeoff; quality-floor variant reduces q<.01 children2,477→1,281 with14/905 relaxed components. Simpler selected interior-centroid split (aggregate exact2×) preserves original boundary edge set,0 degenerate/nonmanifold/reversed,588 narrow children vs583 recreated deployed method, predicted packed buffers −11.6% compared with current Ultra. Prefer centroid only if aggregate2× is sufficient, uniform matching if every face must be bisected. No exported or deployed asset, no visible detail gain inferred. Detailed retained CONFORMING-ULTRA-RESEARCH.md and future rig plan.

Dual-tier extension: exact immutable R4B-final vs actual Aegis-dock final all428 Ultra supplemental occupied-arm legacy rows bit-identical (224 existing occupied affected frames,2,528 frame-material pairs,470,707 sampled vertices,zero free-arm affected), as were all428 Standard rows. No regression in that sampled coarse occupied-body scope; retained known occupied intersections and topology limitations.

Independent exact gait performance replay passed 135 cancellations/45 link transitions/135 roll generation invalidations and1,642 both-tier GLB poses with13.1M actual boot vertices. Six stress directions×1,440 frames no conservative boot overlap; 32,400 live handoff ankles over30Hz/three tempos, min gap7.26mm, grounded correction max1.50cm. Tradeoff: 582/1,860 turnover samples both foot targets >5mm, maximum seven consecutive at30Hz (~.23s) under abrupt 180° lock turn, maximum minimum lift7.81cm. This is bounded visual shuffle, not a physical contact simulation; future rig shortening is documented. Exact source/test hashes retained in final-independent-gait-replay.json and final-gait-lift-diagnostic.json.

Independent exact final visual-system project audit replay additionally 9/9 passed: performance variants (18,522 checks/105 visual variants), directional hit (320 actual poses,512 grip contacts/480 plant checks, numerical-zero errors), optional real-surface traces (90 tempo/cadence cases,3,270 frames, peak2 local draws/24 triangles), charge pure/actual, armed idle interrupted handoffs, cast actual (480 world poses,768 grips,720 contacts,192 free checks,zero free-arm penetration in Standard fixture), original two-handed ready fallback and cast/charge overlay parity. Retained final-independent-art-replay.json with script and output SHA plus compact excerpts. These are project-controlled QA samples; not an aggregate number of unique gameplay cases or a physical device benchmark.
