# Iron Arena changelog

## 2026-12-24 UTC — Marshal V12 playable beta and fit transfer

- Owner requested playable model and sizing sliders. Isolated game from exact Effects Refinement (Git source `4845b01d`; all 298 baseline dist hashes matched live); original combat, arena, spells, controls and timing untouched. Marshal 53-joint presentation retargets authoritative driver; exact 487,000 visible triangles batched to 63 primitives and 51,270,888 byte packed model. Explicit loading progress/integrity/legacy fallback. Game Debug fit lab includes body visual scale 97–103%, 25 regions, 175 pieces (85–115%), saved local preferences, exact reset. Neutral review separately offers 85–115% body scale; explicit Save & copy fit exports model-pinned local JSON, no automatic sharing.
- Final exact WebKit boot/roll/attack/recovery/inspection/Ink passed with zero GL errors; 2,937 numeric poses incl 612 rolls (min sampled visible Y −1.73mm), retained default grip residual .557mm, scale extremes 7.716mm; planted sole −3.97/+3.06mm. Clocked elbow correction transport capped25.2°/30Hz,12.6°/60Hz. Actual game sizing/reset and failure fixtures verified. **Unresolved**: several cross-body chest/vambrace contacts, Sunken Crown cleave prop contacts and deep sprint cloak contact. Physical iPhone/120Hz and unrestricted altered-fit clipping not verified. Separate private [playable beta](https://iron-arena-marshal-playable-beta.freshbunch13.chatgpt.site), not replacement for public Effects Refinement. [Source, exact model pack and independent evidence](https://github.com/Juc3/iron-arena/tree/lab/marshal-playable-v12), commit `ffdbdae5e0c17992577f47e54c4338789f52100f`; run `python art-tools/marshal-playable-v12/install_runtime.py` to restore archived chunks. Main code and game version remain unchanged. Whole viewer Save & copy source commit `5b1af6d63c6508a642186301218750f1c57bfab8`.

## 2026-12-24 UTC — Marshal V12 complete model and fit preview

- Assembled V11 R8/V9 head, eyes and groom with approved original V8 armor plus V9 cloak/tome/historian regalia. Local neck splice z1.57→1.59 and weighted bridge; original 180 wardrobe nodes and eight V11 eyes/groom nodes exact, visible face above z1.60 exact, all 53 bind matrices exact. 542,532 triangles incl hidden inspection (487,000 visible); spatial welded inspection seam zero boundary/nonmanifold edges. Neutral targeted head/bridge/groom vs collar zero, no duplicate old head. Close portrait still has minor collar-edge/card stylization; full gameplay clearance under separate development.
- [Owner-private whole model preview](https://iron-arena-marshal-whole-character.freshbunch13.chatgpt.site) with exact eight-part SHA verification and four neutral angles/portrait. Body scale and 17 armor-region sliders 85–115%; WebKit actual selected shoulder +15%, exact pixel reset, maximum-size framing and context-loss fallback verified. [Exact editable model, GLB and audit](https://github.com/Juc3/iron-arena/tree/lab/marshal-whole-v12/art-tools/marshal-whole-v12), commit `4560e6d1cf02b4c896eb922dfeb6f56e14b5a762`. Main game untouched. Owner explicitly requested gameplay integration and more granular sizing; separate branch in development from exact Effects Refinement snapshot, not stale main.

## 2026-12-24 UTC — Marshal V11 layered groom, private review

- Owner approved hair rebuild. R8/V9 uses 123 sculpted guides, 29,656 anchored native authoring strands and a layered Three.js derivative. 54,374 groom triangles (76.9% fewer than V10) and 175,828 total; five masked anisotropic primitives and one opaque fringe. Original face and eye geometry, UVs, weights, textures, materials, and all 53 joint binds are byte/numerically exact. Real WebKit caught the earlier disappearing beard and exposed rear scalp; V9 alpha and color mip repair plus R8 rear coverage verified in actual browser. Four actual Blender angles and both versions in the [private head-review site](https://iron-arena-marshal-head-study.freshbunch13.chatgpt.site). Some stylized card edges and tiny rear pinholes remain; not a photoreal match.
- Independent ten-pose audit: eight clear; full chin-down and right tilt still contact collar (125 and 10 alpha-confirmed pairs respectively), underlying head itself collides in extreme down. Gameplay integration and Ink & Brass alpha-mask gate deferred; physical iPhone not verified. [Exact editable native/runtime and frozen GLB archive](https://github.com/Juc3/iron-arena/tree/lab/marshal-hair-v11/art-tools/marshal-hair-v11), runtime commit `07dbadca5fa5607b34e2d0a92ab3f0dd5521e2bb`. V10 selectable unchanged, and V8 wardrobe/main gameplay unchanged. No version bump.

## 2026-12-24 UTC — Marshal hair research / V11 plan

- Owner reports the new face and remaining features look better; requests better hair. Preserve V10 face and V8 armor. Read-only groom audit found 235,276 triangles, four primitives and 9,535,080 bytes; exported material lacks hair-direction anisotropy, UVs and tangents. Two parallel specialists recommend hand-shaped Blender guide locks, native curve grooming and a layered card/strand Three.js derivative. See [research and exact audit gates](research/marshal-hair-production-003.md). No asset, gameplay, version or hosted preview changes in this pass.

## 2026-12-24 UTC — V10 standalone head candidate review

- Reset the rejected V9 face with an actual CC0 elderly donor-derived sculpt, two real eye aperture loops, separate eyeballs and editable silver strand groom. V3 localized skin refinement and V8 tapered beard. A2/C2 alternatives archived diagnostically; not selected. Original aged concept remains a separate turnaround reference.
- Exact GLB 356,730 triangles, seven opaque meshes, 13 primitives, 53 original canonical joints, zero degenerate tris and normalized skinning. Actual front and 3/4 rendered. Neutral head and collar tested; extreme chin-down beard clearance and mobile LOD remain unresolved. Independent review finds the face more credible but less gaunt than concept. Owner-private standalone head viewer tested live front/profile/3/4 browser controls; awaiting owner visual verdict before integration.
- [Editable Blender, exact GLB, source and independent review](https://github.com/Juc3/iron-arena/tree/lab/marshal-head-rebuild/art-tools/marshal-head-rebuild) commit `bad8c9b6655254236016e52677ca42f19d8fd0ad`. Main gameplay and approved V8 character review unchanged.

## 2026-12-24 UTC — V9 whole-character exploration rejected; head reset

- Owner rejected the V9 face. The assembled V9 aged head and hair will not be released; prior V8 review remains live. Preserve new reversible long cloak, tome/pouch regalia, editable source and the tested render fallback. Prior body proportions and armor are unchanged.
- [Rejected iteration and engineering archive](https://github.com/Juc3/iron-arena/tree/lab/marshal-complete-character/art-tools/marshal-complete-character) commit `a27274f6979a412bddb4c584d05f1f5c9e2e7ed1`. Includes exact geometry audit plus source-export color correction evidence. Newly generated original-concept-derived head turnaround will guide new distinct geometry candidates rather than further V9 texture tweaks. No main runtime or version changes.

## 2026-12-24 UTC — Marshal V8 modular armor review

- Iteratively redesigned torso, shoulder/forearm, leg and hand armor; refined cloak fit and completed independent layer toggles. Exact 25 V7 underlayer meshes and 53 B2 joint binds retained. 116 added armor/accessory nodes, 389,136 source triangles, 289 skinned primitives, 29 image textures.
- Independent 10-pose audit, 565,760 ray samples: zero visible body contact-face rays, neutral armor/body0 and sabaton/boot0; stress crouch332/682 raw hidden armor/body pairs and elbow90=62, stride32. Review only, not unrestricted combat. Actual native portrait/landscape WebKit verified ten module toggles and seven poses; removing armor reproduces V7 comparator pixel-for-pixel. Physical phone performance unverified.
- [Exact GLB, editable Blender and source audits](https://github.com/Juc3/iron-arena/tree/lab/marshal-b2-armor/art-tools/marshal-b2-armor) commit `e0e27962ef70796efb2aa89ce01ecbd23ef0fc6b`. Owner said the character is starting to look good and asked to complete whole model. Existing gameplay unchanged.

## 2026-12-24 UTC — Marshal B2 clothing foundation (owner-private review V7)

- Owner-selected B2 neutral anatomy and all 53 bind joints preserved exactly. Corrected 3,689 local weight vectors; independently reimported 13 poses reduced added surface-pair intersections 1,165→6. Original 245 baseline pairs and deep-flex compression remain.
- Fitted separate quilted gambeson, trousers, leather boots, belt and mantle. Assembled 221,046 triangles, 31 skinned primitives, one shared 53-joint skin. Independent audit sampled 339,456 rays across six poses; four tiny boot-sole exposure samples in stride and deep crouch waist overlap remain. Verified portrait and landscape native WebKit inspection, independent layer toggles and actual pose deformation. Physical iPhone not tested; this is not production combat approval.
- [Full editable Blender assembly, exact GLBs, scripts, rendered comparisons and audit records](https://github.com/Juc3/iron-arena/tree/lab/marshal-b2-garments/art-tools/marshal-b2-garments) at commit `2dc0c2ea83583cca1f36512fbdb5257010c92636`. Private viewer V7 published; main gameplay and version 0.0.2 untouched.

## 2026-12-24 UTC — B2 scan-first body silhouette approved

- Owner selected **B2** ("Go with B it looks great") after comparing both bodies. Preserve this scan-derived silhouette, proportions and 53-bone canonical rig; A3 is archived as an engineering reference only. Selection is visual foundation approval, not full armor or production animation approval. Next: improve joint deformation and fit independent dark-fantasy undergarments, boots, belt and cloth layers. Live gameplay remains unchanged.

## 2026-12-24 UTC — Marshal continuous anatomy foundation (private A3/B2 review)

- [Two complete skinned anatomical candidates, editable Blender sources, exact GLBs and independent audits](https://github.com/Juc3/iron-arena/tree/lab/marshal-body-foundation/art-tools/marshal-body-foundation). A3 is the 53-bone aged MPFB engineering candidate (26,756 body tris), B2 the 53-bone scan-derived anatomical comparator (84,680 body tris). Three revision rounds removed mannequin-like chest contours, jagged neckline and detached eyes; A3 bind self-pairs 40→0. Both retain known deep-flex collision failures; neither is production-combat-ready. Actual local WebKit verified two candidates, six views and five diagnostic presets, portrait and landscape, skin deformation and exact reset, plus shared Form light. Both are body-only foundations with inspection surface coloring; separate fitted clothes, armor, hair and full gameplay corrections remain next. Private character preview version 3 delivered. **No main gameplay/version changes.**

## 2026-12-24 UTC — Character production reset (20-minute research)

- Owner rejected both Marshal mannequin passes. [Research and modular pipeline plan](research/character-production-reset-002.md) · [Reproducible Blender/Three.js probes and metrics](research/character-production-probes/README.md). Identified zero active skin nodes on V4/V5; verified a complete 26,756-triangle human with official 53-bone weights, two real skinned modules sharing a skeleton, rigid equipment swaps and aged-face/eye fitting. Independently identified deep-joint/garment intersections and rejected automatic clearance correction. Blender Studio CC0 scan-based sculpt alternative verified. No gameplay/model deployment or version change; the rejected preview is retained as historical evidence.

## 2026-12-24 UTC — Marshal anatomy-first body remake (isolated character preview)

- [Redesign report](https://github.com/Juc3/iron-arena/blob/lab/marshal-anatomy-redo/research/marshal-anatomy-redo-002.md) · [same-camera comparison](https://github.com/Juc3/iron-arena/blob/lab/marshal-anatomy-redo/art-tools/marshal/body-redo-comparison.jpg) · [exact source and model](https://github.com/Juc3/iron-arena/tree/lab/marshal-anatomy-redo/art-tools/marshal). Rejected mannequin body rebuilt from fitted human anatomy and angular formed armor. Closed steel footwear and waist corrected after visual rejection; final actual phone-width WebKit passed all seven views, 15 controls, 43 hydrated textures, zero observed GL errors. Private character viewer updated; main gameplay unchanged.

## 2026-12-24 UTC — The Eighth Century Marshal (isolated character preview)

- [Lab report](https://github.com/Juc3/iron-arena/blob/lab/marshal-character/research/marshal-character-002.md) · [Source, exact model and audit](https://github.com/Juc3/iron-arena/tree/lab/marshal-character/art-tools/marshal). Four audited build passes, 300,690 triangles, 32 PBR materials, exact V4 rear-cape assignment, real phone-width WebKit review with no observed GL errors. Actual 3D preview delivered separately; partial art fidelity, not 1:1; main gameplay unchanged.

## 2026-12-23 UTC — Effects reference revisit (verified isolated playtest)

- [Final report](https://github.com/Juc3/iron-arena/blob/lab/effects-reference-revisit/research/vfx-reference-revisit-002.md) · [source and change history](https://github.com/Juc3/iron-arena/tree/lab/effects-reference-revisit). Three independent revision rounds, fuller colored effects, preserved game authority. 111 retained checks plus 2,416 focused checks and real shader-prefix regression passed. Frost remains partial and live trail visual unverified. Separate owner-private comparison; main runtime and existing builds unchanged.

## 2026-12-23 UTC — Independent visual-reference audit (qualified isolated candidate)

- [Complete audit report](research/visual-reference-audit-002.md) · [frozen runtime and follow-up evidence](https://github.com/Juc3/iron-arena/commit/8e993cf74ddc52001ebeb5ba8e48e1483f8e71cf) · [actual arena comparison](https://github.com/Juc3/iron-arena/blob/lab/visual-reference-audit/research/visual-audit-evidence/arena-matched-landscape.jpg) · [actual VFX comparison](https://github.com/Juc3/iron-arena/blob/lab/visual-reference-audit/research/visual-audit-evidence/effects-core-independent.jpg).
- Four real WebGL faults repaired: texture starvation, immutable GPU-resize overflow, cinematic shader collision and five Cel panel attribute mismatches. Scan-derived wet slate/masonry/iron, grounded sentinels and layered fire. Storm, Cinder, Waltz visually improved; Shell readable. Frost, weapon wake, concept gate scale/upper massing, camera cutaway and full Cel fidelity remain partial. 111 retained automated commands plus actual browser-prefix regression passed; 26 GPU map readbacks without errors at real 2× DPR, fourteen actual day/night/Cel frames and nine actual bright-preset/reduced effect frames passed qualified readability.
- Native forced GPU-context recovery exposed briefly blank first restored frame; exact run recovered actual picture and new roll after 0.30 simulated seconds. Isolated invalidation-on-loss mitigation restored visible first frame without stale deletes or GL draw errors, focused lifecycle tests and all 111 retained automated commands plus the actual-prefix shader regression passed on the separate exact mitigation. Remediation patch archived separately, not applied to frozen preview. [Context audit](https://github.com/Juc3/iron-arena/blob/lab/visual-reference-audit/research/context-recovery-audit-002.md).
- Separate owner-only visual comparison preview deployed and 14 served runtime/asset hashes matched frozen source. Main gameplay and existing build deployments remain unchanged, version 0.0.2. This is not production approval or a physical-iPhone/120Hz benchmark; full reference fidelity remains open.

## 2026-12-23 UTC — Eclipse Crucible and visual running refinement (0.0.2)

- [Eclipse Crucible verified build](https://github.com/Juc3/iron-arena/commit/4e4b5255b15e10fdc23e4e5e7b93b3382c9c48a4) ([branch](https://github.com/Juc3/iron-arena/tree/lab/eclipse-crucible)): owner selected the Eclipse concept and the separate owner-only playtest is live. Roman terraces, monumental mechanical furnace portal, paired sentinels, five broken vault ribs, eight grounded lamp supports, original wet basalt radial laurel, and dark industrial skyline. 55 arena batches, 98,540 main and 33,140 shadow triangles; 564 radial seam pairs verified (<2 micrometers), 1,280 actor/target view rays with no occlusion. No change to movement bounds, combat, controls, stamina or version. 109 automated commands passed; 13 hosted asset checks matched. Offline geometry and material renders inspected; physical iPhone and actual hosted browser rendering unverified (owner sign-in wall).
- [Running refinement verified build](https://github.com/Juc3/iron-arena/commit/5d0880db79696bd7dacdd4256db79acc3f0bc8e0) ([branch](https://github.com/Juc3/iron-arena/tree/lab/effects-overhaul)): direct forward boot recovery, accurate airborne toe/heel rocker, reciprocal arm drive and restrained forward lean. Actual CMU motion reference and production model comparison; lateral foot excursion .139→.0208m, free-arm drive 17→51.8°, peak heel lift .147→.246m. Full-speed travel 2.85m/s, steps .760m, cadence 3.75/s, 200 stamina unchanged. 105 existing tests and added visual-cycle test passed; 480 actual armed pose samples across both tiers, zero sampled containment flags and exact grip. Eight live asset checks matched. Same owner-only Effects Lab updated; Eclipse includes identical gait. Main gameplay and previous hosted builds remain unchanged. [Research](https://github.com/Juc3/iron-arena/blob/lab/effects-overhaul/research/run-cycle-visual-research-002.md).

## 2026-12-23 UTC — Coliseum preproduction concepts

- Two original full-resolution concept images archived in [concept-art/coliseum](concept-art/coliseum/README.md): The Ashen Basilica (warm Roman forge cathedral) and The Eclipse Crucible (moonlit mechanical ruins). Both delivered for owner selection before modeling. Concept-only; no runtime, level, version or hosted build changes.

## 2026-12-23 UTC — Effects Lab locomotion, stamina and speed trails

- [Verified branch commit](https://github.com/Juc3/iron-arena/commit/c0641b0a4ffc2253582512cb11ad5c3833b938d4): full-speed forward steps increased from 0.5225 m to 0.760 m (+45.5%) at unchanged travel speed, with a smoothly blended analog walk/jog/run gait, direction-sensitive foot placement and boundary-aware corrections. Stamina capacity increased from 100 to 200 while health, individual costs and regeneration rate stay unchanged; eight consecutive rolls instead of four. Subtle six-ribbon wind contrails follow full-speed movement in one pooled draw; suppressed when blocked, rolling or reduced motion is enabled.
- All 105 chained automated checks passed, including Standard/Ultra gait, analog thresholds, turn and wall checks, stamina and wind lifecycle. Cloud Chrome pose comparisons and eight live asset checks passed. Physical iPhone feel, frame rate and thermal behavior remain unverified. Updated the same owner-only Effects Lab Site; earlier hosted builds and main gameplay unchanged. [Gait research](https://github.com/Juc3/iron-arena/blob/lab/effects-overhaul/research/grounded-stride-002.md) · [wind research](https://github.com/Juc3/iron-arena/blob/lab/effects-overhaul/research/run-wind-002.md).

## 2026-12-23 UTC — Effects Lab orientation hotfix
- [Rotation fix](https://github.com/Juc3/iron-arena/commit/0ab0d17132e3a2fd3b45e3174bc102b6eaa0dde4): reject stale/zero safe-area measurements, recover after delayed viewport settlement, retain touch UI and custom layouts, cancel held controls on orientation switches, and protect editor saves while rotating. Six focused regression suites and Chrome HUD fixture passed in both directions; physical iPhone confirmation pending. Maximum graphics and combat are unchanged. Same Effects Lab private Site updated.

## 2026-12-23 UTC — Effects Lab & Maximum Profile (0.0.2, separate test)

- [Effects overhaul branch](https://github.com/Juc3/iron-arena/tree/lab/effects-overhaul) at [verified commit ce315384](https://github.com/Juc3/iron-arena/commit/ce315384bdddb990797705f473c526964197c8f4). Fifteen concept-derived equipment choices remain, with the five starter props retired from the playable roster and inspection. Legacy saved choices migrate; Rail & Glaive keeps the old motion family and restores the prior loadout. Six elemental presentation palettes, dimensional cast accents, contact particles and actual mounted weapon trails, with no changes to authoritative damage, movement or timing.
- Maximum graphics now opens with Detail, Ultra, 200% selected screen-weather intensity and cinematic effects. Native up to 3× DPR, 4K shadows, higher cloud detail, sharper cel mask, 60 Hz weather overlay. Explicit opt-down persists; combat simulation remains fixed at 60 Hz. Browser presentation is uncapped, 120 Hz when available. Actual device frame rate is not guaranteed.
- All 99 chained automated checks passed on the final runtime; 112,623 pooled-effects frames, 270 mounted-trail cases, 12 cadence/quality combinations, independent GLES shader execution and cloud Chrome boot/visual samples. [Effects research](https://github.com/Juc3/iron-arena/blob/lab/effects-overhaul/research/effects-reference-002.md) · [maximum quality validation](https://github.com/Juc3/iron-arena/blob/lab/effects-overhaul/research/maximum-graphics-independent-002.md). Physical iPhone frame rate and thermal behavior remain unverified. This index leaves main gameplay and existing hosted builds unchanged.

## 2026-12-23 UTC — Forge Arc Touch Lab (0.0.2, separate test)

- Touch Lab follow-up: gameplay now disables native double-tap page zoom while retaining Camera drag zoom, with four targeted regression checks; physical iPhone confirmation pending. [Fix commit](https://github.com/Juc3/iron-arena/commit/793460c8312180b07bbf51386341fb40ae0ffb45).

- [Touch layout branch](https://github.com/Juc3/iron-arena/tree/lab/touch-layout): research-driven mobile HUD, larger clustered actions, actual reserve and cooldown readouts, mirrored/classic presets, fixed/floating joystick, opacity and saved per-orientation editor with drag/tap placement. Existing gameplay, targeting/camera behaviors, keyboard and asset runtime preserved.
- [Research and audits](https://github.com/Juc3/iron-arena/blob/lab/touch-layout/research/mobile-touch-layout-002.md): ten-minute research pass, 96 final regression commands passed, independent geometry/input/contrast checks and phone-sized Chrome HUD fixture. Actual physical iPhone comfort/performance and integrated touch play remain unverified. Main runtime and earlier hosted builds are unchanged by this index.

## 2026-12-23 UTC — Main integration (0.0.2)
- Consolidated the verified Graphics Lab, Arsenal R5, and the preceding Animation mega-swarm/Endless & Ink work into `main` at the user's release decision. The runtime is exactly the verified Graphics Lab `dist` tree `6be44e5f4c05da5169add3bcd54d0432874e4933`; no new combat, animation, or arena geometry changes and no version bump.
- The 20 equipment choices (15 concept-derived additions), six protocols including three area effects, standalone Relic view, earlier animation refinements, and tested mobile-quality fallbacks are now the main source. Day/night HDR, tiled PBR, articulated contact shadows, optional bloom and spatial AA, and Detail-only camera motion blur are included.
- The exact Graphics Lab candidate passed all 96 chained automated commands; independent Mesa GLES shader compilation/synthetic rendering and selected hosted asset checks passed. Full moving-scene TAA, object motion vectors, local ray tracing, final integrated browser visual quality, and physical iPhone performance are not claimed.
- [Graphics research and tradeoffs](research/graphics-overhaul-002.md) · [independent verification](research/graphics-audit/README.md) · [Arsenal R5 evidence](research/arsenal-r5-release.md) · [animation implementation ledger](research/animation-megaswarm-implementation.md).
- This merges source and history only. The previously published public and private Sites remain at their own deployed snapshots. The originating lab branches remain available as archives. The separate `mathresearch` branch is retained as an independent balance-research baseline and has not been merged into gameplay.

The entries below document historical lab milestones and the deployment status at the time of each entry; they are retained for traceability.

## 2026-12-23 UTC — Graphics Lab (0.0.2, separate experimental rendering branch)
- Two locally bundled CC0 captured HDR sources (day/night), lazy safe-frame PMREM, original weather and direct fallback. Four shared PBR normal/roughness pairs and richer 1024px ash-albedo texture; no arena geometry or collision changes.
- Body-plus-articulated foot contact shadow treatment for hero and entire enemy roster; 2048px optional Detail shadow on touch. Existing fog, volumetric cloud approximation and gallery/weather cues remain.
- Optional linear HDR bloom, spatial edge AA and ACES output. Detail-only opt-in depth-reprojected camera motion blur; reduced-motion, hard cuts and direct-render fallbacks. No true dynamic TAA or object motion blur claims. Original Foundry fresh default, prior saved preferences/styles preserved.
- [Graphics research, audit and limits](research/graphics-overhaul-002.md) · [asset provenance](dist/lighting/SOURCES.md). Original R5 and live sites unaffected.

## 2026-12-22 — Arsenal R5 verified release (0.0.2 experimental branch)
- Final fifteen original concept-derived models, reference-facing standalone Studio views, all twenty equipment selections, and three new area protocols. Original five and prior builds preserved.
- R5e Arcana detail and exact cue positions; Carillon outer bell normals and side relief; native gzip Heavy packet transport with raw fallback; source-facing Eclipse viewer-only ordering.
- Assigned damaging focus spells recharge 20% faster; no damage, reserve, timing, support or unassigned changes. Final 96-command local chain passed before interruption, all 15 true-tier samples and software phone-size WebKit passed. Runtime recovered byte-for-byte and published separately; physical iPhone remains unverified.
- [Release and recovery evidence](research/arsenal-r5-release.md) · [Exact runtime manifest](research/arsenal-r5-audits/runtime-manifest.json).

## 2026-12-22 — Arsenal R4 concept fidelity, true-tier QA and Relic review (0.0.2 experimental branch)
- Preserved the original five and existing live build. Continued art-first revisions of all fifteen separate original models, notably open Lantern colonnade, Carillon bell detail, Glass source-contour/color, Cinder arched collar, and Null source-shaped crown/crystal. Lazy per-item Blade/Heavy/Arcana records and exact independent toolchain reports retained.
- New optional Relic view in Armory opens the actual held model in a clean neutral 3D scene, without the character blocking it. Orbit, Studio finish, and panel-aware portrait/landscape framing; return restores prior mounted view and world settings. New mapped concept materials retain more source hue in stepped Ink & Brass lighting. Actual corrected four-relic mounted/front/orbit/Studio/restore browser gate passed.
- Corrected test loader to truly use Standard 65,552 and Ultra 131,104 hero triangles. New roll-only containment flags were fixed with compact phase-stow/hover changes limited to the identified props; old roll lifecycle and exact dock matrices remained unchanged. Verified deep actual-tier Blade/Heavy motion and stow gates and independent area spell cast gates. No claim of continuous collision proof or physical phone performance.
- Broken or timed-out required model packets leave the prior equipment and record active, with retry. Arcana retains exact procedural geometry fallback. Muted-by-default Combat sound, focus-only Flux clarification, accurate target readiness and duplicate render skipping are included.
- Immutable R3a predecessor passed all 92 chained test commands and a complete software Chromium all-20 equipment + all-20 Armory browser test, including two exact matching GPU resource cycles, reset/roll and six protocol choices. R4 current full actual-tier all15 mounted and roll plus actual live AoE damage and mid-windup cancellation pass; full-current npm rerun and further source-facing studio review continue before publication.

## 2026-12-22 — Arsenal R3 runtime and inspection refinement (0.0.2 experimental branch)

- Fixed an independently reproduced Oathglass record selection exception (undefined signature label on base stat lookup), with regression covering every equipment record. The previous equipment remains intact if a new mount cannot prepare.
- Lazy pre-baked original prop packets avoid heavy synchronous mesh authoring on first selection; requests are deduplicated and last-intent-wins. Old gear remains playable while preparing, failed/canceled requests cannot commit later.
- Bounded recent-four custom asset GPU residency releases inactive unique geometry/material/texture resources, retaining shared ownership and CPU sources for reactivation.
- Inspect new gear with Studio light and Concept art directly from the Armory. New-only adaptive camera fit keeps actual mounted prop bounds inside the canvas; world art selection and settings restore on exit.
- Three new distinct whole-body area cast gestures, consistent cue/release tints, perspective focus marker and optional synthesized combat sounds on actual commit/contact only. Reduced Motion skips hidden Moth matrix updates and one decorative Halo fill.
- Candidate stale-mask fail-safe for attached ink avoids solid-black armor if the coverage target is empty. All changes remain experimental until repeated actual current browser and deep pose/asset audits pass.

## 2026-12-22 — Arsenal concept-first integration, checkpoint R2 (0.0.2 experimental branch)

- Fifteen original art sheets completed and checked before any new model authoring. Fifteen volumetric props now selectable with their own records, lazily requested reference images, and family-aware carry/grip constraints. Art surfaces remain under active visual refinement.
- New cast-only foci use direct labeled protocol shortcuts on J/K/L and inspectable spell previews without spending live reserve. Three original area protocols use bounded hit budgets, equipment hues, pooled meshes and quiet Reduce Motion treatment.
- Initial candidate grip/cuff flags were corrected on four new art models. Compact roll stow of cast-only foci now levitates, avoiding the inherited physical latch. Added actual mounted and per-component roll probes, pure move/authority comparison and actual phone-width browser QA.
- Added original Oathglass Point narrow virtual gesture and nine distinct noncontact anticipation/recovery accents. The existing five weapon specs, input, active hit ticks and former spells remain unchanged. Further adversarial clearance and browser checks precede release.
- [Design plan](research/arsenal-expansion-plan.md) · [Area protocol research](research/arsenal-aoe-design.md). No physical iPhone performance claim.

## 2026-12-22 — Final adversarial holdout refinement (0.0.2 lab branch)

- A late seeded lifecycle found a new Aegis entry-pose fixed-ray containment flag that did not occur with the original empty-roll presentation. Independent five-direction and signed solid-angle winding checks indicate the sampled point was actually outside (nearest actual triangle about 16cm); this is a QA ray-parity ambiguity, not evidence of a large physical penetration. Retain the existing strict release gate conservatively rather than change tolerances for a hand-picked edge case.
- Aegis now joins Anvil/Survey in middle-only compact stow, retaining the original roll body, hidden edges and no occupied hand solver. Rivet/Weavers retain the fully tested held-retraction treatment. Remove unused shield-only carry/pulse paths and hidden second-mount bookkeeping drift. Exact gameplay/roll clock, damage, reserve, input and original ordinary-ready pose remain unchanged.
- [Adversarial containment and conservative decision](research/aegis-conservative-cross-audit.md), [final source manifest and implementation evidence](research/animation-megaswarm-implementation.md). The prior full-shield checkpoint below remains historical, not this final runtime's behavior.

## 2026-12-22 — Animation mega-swarm, final integrated refinement (0.0.2 lab branch)

- Original phase-stow visual during rolls: Rivet and Twin Weavers keep audited hand stations during the entry/exit retraction, Aegis has a distinct deliberate outboard phase release, and Anvil/Survey show a compact chassis-mounted form only during the middle while their original empty-roll body and hidden edges remain exact. No new roll timing, iframe, reserve, root travel or hit state.
- Bell Rook clapper preparation distributes the visual motion across late warning while preserving original active peak and hazard timing; Lantern Ray flying silhouette retains measured floor clearance.
- Expanded independent holdout review rejected the experimental two-handed ready and active support-arm fits that introduced new material-pair intersections. Original ready support code remains byte-identical to R4B; known occupied support-arm limitation documented rather than hidden.
- Independent real fixed-step cold and high-carry roll lifecycles, both geometry tiers, no new visible dock/prop/body intersections within accepted sampled scope, warmed allocation identity and exact gameplay trace comparisons. [Implementation and limits](research/animation-megaswarm-implementation.md) · [roll research](research/roll-stow-animation.md).
- Offline editable Blender inspection and pinned Three.js r180 runtime; reusable test-only motion, mesh, CPU and browser fixtures retained. No claim of physical iPhone FPS or universal continuous collision clearance.

## 2026-12-22 — Animation mega-swarm, fourth integrated milestone B (0.0.2 lab branch)

- Distinct paired/hammer preparation and recovery body levels, stronger single-weapon free-arm acting, and verified clearance of formerly intersecting exposed forearms.
- Shear preparation path refined for original mounted paired prop continuity without altering its contact window.
- Robot lower socket/knee articulation through abrupt locked turns; actual foot-synchronized upper and carry motion, velocity-aware lifted-foot cancellation.
- Armed idle gestures now survive the hand solver, with bounded transition into casts/attacks; optional held charge visually gathers before actual accepted release.
- High-refresh duplicate non-contact presentation ticks use bounded authored sampling without advancing simulation. At active/contact and 30/60Hz fixed cadence the original keys remain authoritative.
- [Research, evidence, known occupied-support intersections and limitations](research/animation-megaswarm-implementation.md).

## 2026-12-22 — Animation mega-swarm, fourth integrated milestone A (0.0.2 lab branch)

- Stronger active whole-body performance without moving the audited mounted prop or hand contact stations. Preparatory support transfer aligns the visual core over the real planted sole.
- Optional subtle prop traces use actual visible surface geometry (off by default, Reduce Motion disabled), and a concise cast-focus cue reuses the existing FX pool.
- Lantern Ray fin bank and brief body clearance now preserve the visible flying silhouette instead of slicing through the arena floor; gameplay root, warning and timing are unchanged.
- Faster local mechanical linkage transform preparation and a test-only exact broad phase; no new character assets in the shipped build. Armory carry state no longer inherits field movement, and offline Blender review adds studio angles/floor and compressed storage.
- [Measured evidence and limitations](research/animation-megaswarm-implementation.md).

## 2026-12-22 — Animation mega-swarm, third integrated milestone (0.0.2 lab branch)

- Stable whole-body motion through hard gait reversals and strike handoffs; optional lowered unlocked carry versus locked ready posture. Separate visual-only carry smoothing, exact hand/foot/weapon constraints and original combat timing.
- Independently tuned Cleave lead-in and Aegis Drop C preparation; two Survey recovery paths smoother. Retained supplemental mesh-surface diagnostics and documented older residual shallow intersections.
- Directional visual response to damage with bounded full-body brace; no gameplay stagger or input interruption. Attack, dodge, cast and Reduce Motion suppress this additive feedback.
- Armory replay of selected move, A/B/C presentation variants or cycle, and .5×/1×/1.25× playback. Touch targets validated at 320×568, 390×844 and 844×390 in Chromium.
- Editable original 60Hz Blender inspection scenes generated from real Three.js runtime poses, outside shipped assets; local/world transform checks and phase markers. Research notes, alternatives and limitations retained.
- [Implementation metrics and audit ledger](research/animation-megaswarm-implementation.md).

## 2026-12-22 — Animation mega-swarm, second integrated milestone (0.0.2 lab branch)

- More articulated windup/recovery pelvis, chest and head performance, preserving grounded feet and exact held-prop compensation. Three deterministic non-contact visual variations per accepted original action, including links/charges; zero variant offsets throughout active strikes.
- More responsive world-planted direction changes, airborne boot separation and exact equivalent Three.js world-matrix optimization. Posture verified in matched before/after render sheets, not device FPS.
- Original distinct body performances for Arc, Flux and Shell casts with planted feet, exact hands, no protocol timing/effect changes and interruption/Reduce Motion handling.
- Narrow active-only elbow-pole corrections for Rivet Sweep/Cleave and Weaver Cross/Double; Cleave cuff standoff resolves the known old sampled dense contact collision. Unvalidated broad alternatives discarded. Four selected moves improve peak sampled rotations over 30–120 Hz; further scrutiny of other motion trajectories continues.
- [Research, measured improvements, rejected candidates and limits](research/animation-megaswarm-implementation.md).

## 2026-12-22 — Animation mega-swarm, first integrated milestone (0.0.2 lab branch)

- Weapon-specific authored secondary-arm performance for all six single-weapon sword/plate actions; separate anticipation, contact, follow and release, blending the unarmed limb without driving gameplay.
- Independent torso/head choreography and bounded hip/stance compression across all fifteen attacks, with original contact anchors and hit windows. Non-contact path curvature and recovery now vary by move, with meaningful windup and follow-through differences for link/charge variants.
- Confirmed-hit combo recovery settles blade, shoulder, stance and foot posture at the exact eligible follow-up gate; misses retain the complete normal recovery. No free action, timing, damage, reserve or contact changes.
- Interrupted stationary attack footwork no longer snaps a lifted boot to reset. Epoch-safe turnover preserves contact, blends the moving foot back to gait, and keeps true dodge/reset authoritative. Added bounded heel/toe articulation to attack steps.
- Independent real-rig tests, matched before/after Chromium pose sheets, and [retained research / acceptance gates](research/animation-megaswarm.md). A candidate arm IK pole correction failed real mesh containment and was not accepted; further iterative work continues.

## 2026-12-21 — Foundry combat depth test (0.0.2, test branch)

- Fifteen weapon-specific hit-confirmed follow-up routes reward landing an opener and choosing a different move during its recovery. The correct button gets a distinct cue; misses, repeated buttons, insufficient reserve and charged attacks cannot trigger a free chain.
- Optional **Debug → Combat → Hold third attack to charge** adds five heavier finishers. Quick taps keep the original action; charging spends additional reserve and lengthens commitment. Cancels on roll, damage, pointer cancellation, focus loss or weapon change.
- **Debug → Combat → Protocol** equips Arc Lance (non-homing ranged bolt), Flux Pin (temporary slow and one melee reserve refund) or Temper Shell (one reduced-damage hit, no healing). CAST in Combat/Endless performs the equipped protocol. Target lock is still independent; interrupted channels consume no reserve.
- New bounded original spell effects and a configurable Cast touch control; guided drills unchanged.
- [Protocol and combo design, controls and audit](research/protocol-combat-preview.md). Original attacks and gameplay modes retained. No real iPhone performance claim.

## 2026-12-21 — Asset & tempo lab (0.0.2, test branch)

- Original Blender-authored redesign pass for Praetor and all five machines; Praetor now has a recessed split visor, segmented respirator and two-tone chest and shoulder armor: laminated armor, articulated housings, refractory tiles, jacquard cage, tiedown spine, plated dorsal casing and segmented wing markings.
- Standard roster 144,440 triangles (previously 131,840); Ultra 288,880 and loaded only on request. All 107 named non-mesh node transforms and resting bounds match. Added one roster mesh batch.
- Five fantasy weapon props have inset tooling, layered head geometry, reinforced surfaces and more coherent mechanical accents. Flat striking faces, grip transforms and all original contact windows are unchanged.
- Foundry Court has seated limestone pilasters and cornices, bronze gate hardware and a new original stone map. Same playable footprint, 38 main batches and 26,300 shadow triangles.
- Armor uses distinct polished, cast and elastomer finishes, with a lighter shared six-texture set (480,961 bytes).
- Free, Combat and Endless now default to 115% fixed-step tempo; Debug → System offers 100%, 115% and 125%. Guided timing and rail drills and camera controls remain baseline.
- [Asset and tempo research / audits](research/asset-tempo-study-002.md). Automated suite passed. Desktop WebGL preview reached the arena; no physical iPhone performance measurement. Public build remains unchanged.



## 2026-12-21 — Isometric Field Study (0.0.2)

- **Cel-Shaded · Ink & Brass:** Praetor’s raked crown, asymmetric shoulder guards and reshaped calf plates sit on the existing rig. A true exterior ink contour follows the animated armor through gameplay and inspection, with one additional draw and no fullscreen pass. Other art presets retain their original geometry.
- **Foundry Midnight:** a restrained edge lift helps read the hero’s helmet and armor without raising the sky, floor or cue brightness. Enemy foot warnings use a dark keyline and pale core; the red lock ring, danger footprints, attacks, and hit timings remain intact.
- **Dodge:** a late tap can queue during the end of a normal attack and commits at the first eligible tick. The Roll button shows when it is ready, committed, queueable or queued. Touch cancellation clears the queued dodge; calibrated Rail & Pike timing is unchanged.
- [Research, exact checks and held experiments](research/isometric-field-study-002.md). Desktop Chromium verified selected phone-size WebGL frames and mobile-layout control tests; real iPhone performance is not yet measured.

## 2026-12-21 — Foundry Midnight & Ink (0.0.2)

- Rebuilt **Cel-Shaded · Ink & Brass** with original comic-book contour ink, hard shadow bands and surface hatching.
- Added **Foundry Midnight**, an eleventh world sky with substantially darker fill. Eight arc-lamp fixtures surround the coliseum; four supply local, non-shadow-casting light.
- Added **Lamp effects** under **Debug → Visuals** for comparing shader-based beams, glow and rough floor sheen with direct lighting only. These effects are not hardware ray tracing.
- [Art references and graphics audit](research/foundry-night-and-ink-002.md)


## 2026-12-21 — Armory Moves & Clarity (0.0.2)

- Replaced cosmetic swing variants in normal play with **15 separately selectable moves**. Touch: three named buttons. Desktop: **J/K/L**. Rail & Pike retains its original calibrated attack and input.
- Rivet: Draw Sweep / Vertical Cleave / Rising Return. Anvil: Die Drop / Piston Ram / Foundry Lift. Survey: Gauge Thrust / Wide Rake / Counter Check. Weavers: Cross Cut / Scissor Shear / Double Sweep. Aegis: Gate Shove / Rim Swipe / Bulwark Drop.
- Each attack has a distinct stance, arm path and encounter shape. Double Sweep can contact twice through two independent windows; a dodge during one window neither blocks nor consumes the other.
- Added attack-specific lead steps, planted weight shifts through legs and hips, non-gripping arm counterbalance, four telescoping elbow/knee assemblies and four moving back vents. The Armory widens to keep the whole move in frame. Kept both hands seated on modeled grips.
- Re-authored native 1024² armor color and normal maps, plus a seamless 768² ash floor. Raised mobile Auto's starting scale without adding antialias passes, and staged decoded texture uploads outside committed moves.
- Added a session-local first-dodge trace under **Debug → System**. Reports submission, not GPU presentation, and retains long foreground gaps.
- [54-pattern research](research/forge-attack-study-002.md) · [Move, stance, and clarity checks](research/forge-moves-and-clarity-002.md)


## 2026-12-21 — Weight, Motion & Outer Foundry (0.0.2)

- Added **15 procedural swing paths**, three per weapon, with type-specific timing, two-hand/paired-grip constraints, and a **Play swing** cycle in the Armory. Preserved the existing gameplay contact windows, reach, cost, and damage.
- Added 60 Hz mass and inertia for six chassis and five weapon assemblies: approach/braking, constrained recoil, free-contact yielding, and weight-dependent contact fragments. Updated all ten machine attack tells without moving committed danger footprints.
- Added procedural **forward, lateral, and backward dodges** in regular play. Each direction has its own travel envelope and cadence. The two calibrated roll drills, invulnerability, and reserve cost remain unchanged.
- Removed the first-dodge half-float blur pass in the isometric runtime. A lightweight, optional peripheral accent replaces it. Slow foreground frames no longer discard the roll input; if WebGL restores, play resumes without replaying stale taps.
- Cleaned up Debug into **Combat**, **Visuals**, and **System**. Added a saved **0–200% screen weather intensity** slider, with the same particle budget and protected center.
- Added a continuous scenic exterior with rail remnants, ash fields, workshops and distant ruins. Dynamic orthographic depth keeps the floor visible at extreme fits. Same playable arena, no new collisions or shadow passes.
- [Swing research and audit](research/forge-swings-002.md) · [Weight model](research/forge-physics-002.md) · [Dodge, startup and exterior](research/forge-field-002.md)


## 2026-12-21 — Ink & Brass, orbit, weather, and Practice (0.0.2)

- Added **Cel-Shaded · Ink & Brass** and four optional **Screen weather** effects to Debug. Existing looks and world weather remain available; atmospheric layers stay away from the primary action.
- Added a 5 m automatic target lock for combat enemies without removing manual tap selection. Unlock takes priority until you back out; noncombat drills keep manual selection.
- Added **Camera** hold-and-drag orbit with angle-aware movement, tap selection and foreground cutaway. The game is still orthographic and defaults to its original diagonal.
- Reworked hand and cuff support, Survey’s separate forward grip, Aegis rear clearance, and Anvil rear cap. No combat balance change. Confirmed no hard-part weapon penetration in 160 sampled cases outside intended grip contact; device and between-sample testing remain open.
- Cleared redundant active-combat objective text from the warning floor while retaining the top cue and Practice instructions.
- Added non-damaging **Rail & Pike** and harmless two-charge **Calibration Annex** exercises. Normal combat behavior is unchanged; there are no usable combat spells.
- [Visual and practice notes](research/visuals-and-practice-002.md)

## 2026-12-21 — Foundry Armory (0.0.2)

- Rebuilt the five player weapons with modeled depth on all axes, beveled bodies, real gaps and connected visible hardware. Added hand-aligned grips, bilateral support where intended, and small phase-driven mechanical details.
- Added an in-world record for each weapon with its history, parts, handling and gameplay stats. The paused in-hand viewer can orbit and browse without changing the equipped weapon.
- Confirmed impacts now have distinct short chips or rings, with restrained smoke on Anvil and Aegis, optional metallic audio, and a reduced-motion alternative. No new damage, weapon moves, or spell mechanics.
- [Art and QA notes](research/weapon-art-depth-002.md)

## 2026-12-21 — Isometric Foundry becomes the main build (0.0.2)

- Gameplay now uses the fixed orthographic top-down camera only, with screen-relative movement and masonry cutaway. Model inspection retains its rotatable close-up.
- Tap or click a live enemy to lock on. The selection is a pulsing red-gradient ring on the floor under the machine, never a floating square. Reduce Motion makes the ring static. A repeat tap or empty tap doesn't clear it; tap a different target or use Unlock.
- Preserved joystick drags and two-thumb input, the same Foundry, weapons, machines, and Practice modes. Direct selection doesn't start an attack; unlocked attacks use the character's movement/facing, and a committed swing keeps its sampled direction.
- The original first-/third-person build is archived separately on [versions/0.0.2-perspective](https://github.com/Juc3/iron-arena/tree/versions/0.0.2-perspective).

### Isometric research notes

- Completed the 30-minute specialist pass on camera/readability, weapon moves, and fictional spells. Added the linked phone checklist, spell test plan, and reproducible fixed-step timing fixture. No gameplay changes from this research-only entry.

- [Research index](research/isometric-research-002.md): directional camera/room studies, five weapon roles and ten enemy tells, and a proposed limited spell prototype. These are design and validation notes, not newly shipped spells or rooms.

Current game version: **0.0.2**. Each new change goes here and in the README release history.

## 2026-12-21 — Foundry Combat Lab (0.0.2)

- Default boot is a clear arena. **Debug → Combat bench** equips one of five original weapons, spawns a single selected machine, or clears the floor. Off-center spawns stay in view; at an outward-facing boundary, a new duel stages at the dock.
- Added original meshes and camera-specific procedural carry, windup, strike and recovery for Rivet Edge, Anvil Driver, Survey Pike, Twin Weavers and Aegis Plate. Distinct costs, reach and recovery change the rhythm. Aegis is a bash rather than a guard.
- Added five mounted enemy mechanisms and ten scripted attacks: Bell Rook's Bell Clapper and Bell Skirt, Kilnback's Slag Stamp and Kiln Fan, Loomstalker's Shuttle Shear and Spindle Line, Trunnion's Guide Rail and Track Spade, and Lantern Ray's Prism Sweep and Lens Fold.
- Added integrity, real roll protection, footprint/range checks, stance-aligned player contact, one late recovery input, and restrained contact feedback. Fixed stencils and high-mounted indicators complement an independent text cue; no effect changes damage or camera.
- Combat pursuers plant feet or use their own track/rotor movement and stop tracking during a committed move. They wait for a route out of a committed danger zone where the sampled current movement can escape. This is not a guarantee for every input or device.
- Kept the Foundry’s geometry and paths. Refined cool floor marks, limestone/basalt contrast, and furnace light without adding arena batches. Circuit, Dodge timing, and Free floor are still noncombat.
- [Research and QA](README.md#foundry-combat-lab--002)

## 2026-12-21 — Foundry moveset design study (documentation)

- Added a 20-minute specialist research record: five machine roles and 15 move/recovery concepts, three fictional boss concepts, weapon and ability families, iPhone-focused cue design, synthetic camera/movement/reserve checks, and a prioritized noncombat experiment.
- No gameplay, rendering, model, or version changes. The Foundry build at that point remained noncombat.
- [Foundry field manual](research/foundry-combat-design.md)

## 2026-12-21 — Art Styles Lab (0.0.1)

### Character geometry

| Model | Original triangles | High-detail triangles |
| --- | ---: | ---: |
| Praetor Vane | 30,008 | 60,016 |
| Kilnback | 3,804 | 7,608 |
| Loomstalker | 3,552 | 7,104 |
| Trunnion | 9,500 | 19,000 |
| Bell Rook | 9,312 | 18,624 |
| Lantern Ray | 9,744 | 19,488 |
| **Total** | **65,920** | **131,840** |

- Added 53 shallow relief panels on larger model faces, with modeled beveled edges. Adaptive tessellation accounts for the remaining increase. Materials, primitive slots, named articulation, and original vertices remain intact.
- Added a reversible, on-demand density switch. It swaps only geometry, does not reset the session, and preserves the regular startup download. Original and high meshes use the same 211 authored primitive slots.
- Retained a deterministic generator and a Three.js loader audit for all six GLBs.

### Art and controls

- Added Cobalt Noir, Ivory Monument, and Ember Graphic alongside Original Foundry. They change the character finishes, stone, and lighting with no new render passes or textures.
- Consolidated appearance, mesh detail, weather, graphics quality, perspective, camera bob, motion blur, model inspection, and diagnostics under **Debug**. Kept move/look, roll, lock, target cycle and practice in play.
- Saved lightweight display preferences locally; kept detailed meshes optional for each launch. Preserved all weather choices, patrols and drills. No attacks or damage.

## Earlier 0.0.1 updates

- **Training Shift:** south-facing dock, marked approach, distinct held target locks and completed locked-roll check; dodge timing, free floor, deterministic reset, visible recovery feedback, contrast and WebGL recovery fixes. [Souls design study](research/souls-design-study.md).
- **The Foundry:** original six-model Blender roster, Roman Foundry court, ten weather presets, first-/third-person movement and model inspection.
- **Art & Motion Lab and first playable:** layered armor, planted footwork, 256 idle variants, optional motion effects, touch controls, and the core roll and lock audits. See the [full release history](README.md#release-history).

## 0.0.2 animation test (separate build)

- Added new load, contact and recovery motion to all 15 player attacks and all 10 enemy attacks.
- Updated directional gait, idle weight transfer, dodge catch and enemy locomotion.
- Added a private Die Drop comparison that pairs the current rig and Blender pilot under the same camera and timing. No damage or rules change in the comparison.
- No version bump, arena geometry change, hit-window change or live release promotion. See [audit and reproducibility notes](research/praetor-animation-overhaul-002.md).

## 0.0.2 Endless & Ink (separate test)

- Replaced internal ink lines with a depth-tested exterior character contour and removed visual tutorial cards.
- Added Endless one-at-a-time fights, defeat replacement and Retry Endless.
- Corrected weapon working faces, added distinct hit effects for both sides, and articulated ten enemy attack silhouettes around their hardware.
- Seated coliseum masonry and rubble, improved stone maps and perimeter lighting, and added a vertical, persistent camera zoom slider.
- Preserved the live arena and release; see [detailed notes](research/endless-and-ink-002.md).
- Promoted the former High meshes to Standard and added a lazy Ultra tier with exactly twice as many triangles.
- Added a portrait/landscape touch layout editor with individual move, resize, save and reset for 17 controls.
- Rebalanced standing, walking, running, strafing and stops around planted support. Dodge and strike timing are unchanged.
- Added distinct lower weapon ready holds with grip-constrained, gait-synced carry motion and a blend that leaves the active contact poses untouched.
- In a follow-up, moved the ink onto the actual inside edge of the visible model and unified Ink & Brass across the scene, sky, weather, weapons and impact effects.
- Fixed Camera-button vertical drag: up zooms in, down zooms out, and horizontal drag rotates without changing the isometric tilt. The gesture shares the saved zoom and limits of the Debug zoom slider.
- Zero player health now respawns Praetor at the main dock with a clear arena, full health and reserve, and no queued Endless spawn.


## December 21, 2026: test build log

Historical main-only index of test snapshots and publication status at the time. Their verified source changes are now consolidated into main; separately hosted builds and archived branches are unchanged.

- **Praetor Motion Lab:** Blender-authored character and one grounded, two-handed attack; frame scrubber and silhouette comparison. [Source, notes and checks](https://github.com/Juc3/iron-arena/tree/lab/praetor-motion)
- **Animation overhaul:** new player idle, gait and dodge motion, 15 player attacks and 10 enemy attacks, plus the isolated Die Drop comparison. [Source and test changelog](https://github.com/Juc3/iron-arena/tree/lab/animation-overhaul)
- **Endless & Ink (test available):** exterior-only ink, a cleaner playfield, Endless bouts, distinct enemy attacks and hit effects, revised coliseum materials and lighting, weapon ready carries and balanced walking, Standard/Ultra meshes, vertical zoom, and an editable touch layout. [Source, checks, and detailed changelog](https://github.com/Juc3/iron-arena/tree/lab/endless-ink)
- **Endless & Ink follow-up:** ink now sits inside Praetor’s visible silhouette, and the cel treatment extends across the scene. Hold Camera and drag up to zoom in or down to zoom out, without tilting the view. Horizontal drag still rotates. Defeat automatically restores Praetor at the dock and clears the fight. [Follow-up source and checks](https://github.com/Juc3/iron-arena/tree/lab/endless-ink) · [Camera zoom fix](https://github.com/Juc3/iron-arena/commit/3c6e1da90637eb451b65276f0380a57edefaea5d)
- **Foundry assets, tempo and combat depth (public test available):** all six original roster models refined, richer weapon props and stonework, 144,440 Standard / 288,880 Ultra roster triangles, 115% default gameplay tempo with 100% and 125% alternatives, 15 choice-led hit-confirmed combos, five opt-in hold-to-charge finishers, and Arc Lance / Flux Pin / Temper Shell protocols. Phone-size preview identified a Cast/Lock overlap; the corrected layout was audited across five viewport sizes. [Detailed changelog and source](https://github.com/Juc3/iron-arena/tree/lab/endless-ink) · [exact test commit](https://github.com/Juc3/iron-arena/commit/59153275b7d6d570a0ea542750e623df2e05aaad). At that test release, older production gameplay was unchanged. [Public playable test](https://iron-arena-endless-test.freshbunch13.chatgpt.site).

## December 22, 2026: animation mega-swarm lab

- **Animation Lab (separate 0.0.2 test):** successive verified checkpoints refine full-body attack performances, planted locomotion, ready and idle motion, combo handoffs, casting and damage reactions, enemy articulation, and an Armory replay with visual variants and playback speeds. At that milestone, the existing public game was unchanged. [Lab source and full changelog](https://github.com/Juc3/iron-arena/tree/lab/animation-mega-swarm) · [Research and alternatives](https://github.com/Juc3/iron-arena/blob/lab/animation-mega-swarm/research/animation-megaswarm.md) · [Implementation metrics and limitations](https://github.com/Juc3/iron-arena/blob/lab/animation-mega-swarm/research/animation-megaswarm-implementation.md).


## 0.0.2 — Ironroot March animation checkpoint (2026-12-25)

- Synchronized the exact deployed Ironroot March runtime and assets. Scoped single-rig Free Floor source motion, natural acceleration/braking, existing top speeds and original combat physics preserved.
- Mobile launch uses one character rig and a temporary lighter graphics path; physical iPhone retesting remains required.
- Added Codex handoff, source notices, referenced tools, and checksums. Experimental native hands, generalized braking, direct turning and equipped cloak remain outside live.
