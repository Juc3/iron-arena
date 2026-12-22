# Next-rig research: separate mechanical hands, not more elbow-pose heuristics

Research-only pilot, 2026-12-22. No production model or runtime changes. Original project art and actual Three.js r180 assets are used, not copied game motion or downloaded commercial models.

## Why this matters

Current Praetor authoring generates detailed original forearm, wrist shaft, palm, finger and thumb meshes, but routes palm/finger/thumb into the same **elbow / material** buckets. The browser rebuilds 13 original chassis pivots; occupied hands substitute two procedural grip-shell draws per hand and clip the baked source fist out of selected elbow meshes. This was a clever compatibility workaround, not a true independent wrist/finger rig. Additional arm pose offsets alone cannot reliably solve all of the old arm/torso and tiny cuff intersections. A higher polygon count adds no new articulation.

The precise next step is a separated, constrained original hand assembly, with each rigid part attached to a named, mechanically meaningful joint. The existing runtime hand and foot station authorities remain until the new model/rig is verified. Do not just attach a second hand over the old one or weaken clearance tests. The current two-hand ready-fit alternatives were rejected in the final animation work; retain their evidence for the redesigned arm/hand.

## Two actual Blender 4.3.2 offline alternatives

Both pilots reuse the unchanged authored base shapes and UVs; the original forearm wrist shaft remains in the elbow. They add one independent wrist, four coarse independent digits and one thumb per side. Each has a short neutral → curl/turn → release proof clip, not a combat animation. The original digit is one rigid elongated shape and hinge ornament, so this coarse pilot does not claim a fully segmented natural finger. A final art pass should physically separate phalanges, hinges, thumb articulation and palm joints with plausible clearances.

| Metric | frozen source base | rigid independent pivot meshes | rigid-weight skin |
|---|---:|---:|---:|
| Triangles | 32,776 | 32,776 | 32,776 |
| GLB primitives | 64 | 84 | 68 |
| Independent hand joints | 0 | 12 | 12 |
| GLB bytes incl proof clip | 2,252,240 | 2,280,104 | 2,322,416 |
| Original rest triangle mismatches | - | 0 | 0 |

A rigid skin binds every vertex to exactly one bone (no rubber bending, no blended material seams). The actual hand mesh remains two authored material batches per side; four skinned primitive meshes share two six-bone hand skins. The rigid pivot version duplicates material batches per moving digit, ten per side. The skinned route adds 4 primitives instead of 20, for ~3.1% source GLB size growth instead of ~1.2%. Current legacy held shell replacement already costs 2 draws per occupied hand; removing that workaround in a future integration can offset some new hand batches. No mobile GPU FPS claim.

## Verification from actual generated files

- Blender rigid-skin rest evaluated vertex error ≤3.1e−8m; edge-length preservation within rigid bone segments ≤4.5e−8m under proof pose; original elbow geometry movement error 0. Both hands visibly articulate >.025m in sample. Rigid pivot version rest relocation error ≤7.5e−9m.
- Real vendored Three.js r180 GLTFLoader: every 32,776 triangle matches the **frozen source** in original legacy bucket, material name, world corner positions and UV coordinates. Both pilots: zero unmatched triangles, UV error 0; max corner error skin 2.573e−8m, rigid 3.73e−9m. Actual AnimationMixer moves hand meshes, no unrelated mesh sample motion.
- Real frozen makeFoundryHero reparent (neutral hand only): skinned hand under original elbow hierarchy, 48 actual gait/roll pose cases, 171,072 corner samples, max hand world error 2.573e−8m. All 1,188 actual hand triangles have one uniform joint; rigid single-influence data verified. This is encouraging compatibility, **not yet production grip integration**.
- Real skin culling study: 121 animation samples, ~266k deformed hand vertices; bind-pose bounds miss moving vertices (up to 10.19mm beyond a rest sphere). Three.js r180 explicitly requires updating animated SkinnedMesh bounds. A conservative authored local envelope from approved hand joint ranges, validated against animation poses, is preferable to per-frame full mesh scanning where possible. Pilot proof clip union spheres are .111–.119m radius; not a validated final gameplay envelope.
- Art source and output SHA256 retained. Original .blend plus .glb generated for both paths; no runtime dependency, no deployment, no external generated mesh.

## Migration gates, not a drop-in swap

1. Freeze the art interface before adding the new rig: 13 existing chassis pivots and current root/foot stations remain; add hand, finger, palm and prop docking anchors with explicit local transforms, stable names and joint ownership. Separate actual gauntlet part geometry, design readable silhouettes at gameplay camera scale. A second isolated proof can split fingers into distinct articulated phalanges instead of our coarse rigid single-digit pilot.
2. Replace the legacy world grip sleeve and cuff clipping only for the new hand rig, not for archived models. The existing analytic wrist IK remains authoritative but drives a physical wrist/palm frame, then per-digit constraints around the original fictional prop grip socket, with explicit joint limits and blend to open/released hands. A two-hand prop holds both existing authored station transforms; change character hold geometry before changing gameplay hit state. Never fake one hand's station by scaling its reach.
3. New model density pipeline required. Current detail-build.mjs explicitly rejects skins, animation and unknown vertex attributes, and arithmetic midpoint interpolation of JOINTS indices would be invalid. This pilot's rigid-weight faces are uniformly one bone, so a skin-aware in-plane subdivision can copy that joint index and weight exactly while interpolating only geometric attributes; maintain inverse bind matrices and untouched animation accessors. Or author all tiers in Blender before glTF export with matching bone order/primitive slots. Validate each tier's actual deformed vertices and whole hand envelope, not just triangle counts. Current Ultra/Standard geometry-only swap cannot be assumed valid until matched skin schema is proved.
4. All QA mesh checks that currently transform raw position attributes must use actual deformed SkinnedMesh.getVertexPosition when skins are enabled, including floor/arm/prop clearance, silhouette mask and bounding tests. Test known fixed-ray false-positive cases with robust surface/winding comparisons, while preserving the main regression gate. Do not accept merely because static bind mesh passed.
5. Author an original pocket mechanism for the compact back-docking visuals: named receiver surfaces on the actual dorsal chassis, matching prop anchor interfaces, articulate cosmetic decorative covers and latch motion without affecting attack timing. The current merged prop templates group by section/material; the compact scaling is deliberately a sci-fi presentation, not a physical fold. Current full-dock cap clearance is mostly 0.28–3.87mm, with second Weaver intentionally ~9.82mm for collision margin. True matching socket geometry should replace this visual gap in a future art pass.
6. Golden-frame reviews with front/side/rear and gameplay-isometric silhouette: relaxed ready, practical contact, release, tuck, dock, reverse, recovery. Independent reviewers compare all 15 original actions including current link/charge compatibility, moving/locked variants, first-run/interrupt/reset, two tiers, 30/60/120Hz and all tempos. Preserve actual fixed combat values and no new contact/clipping regressions. Render native-duration playback and test on real iPhone, not CPU only.
7. Performance tradeoff: actual shader skinning on ~2,198 rest hand vertices vs 16 extra material draws in rigid independent alternative. Measure device GPU CPU draw overhead, shader cost, memory and first-appearance cache warm-up with current Quality controls. No assumed speedup; switch to rigid transforms if measured on real mobile as better despite draws. Explicitly warm skins/geometry in ready path, never allocate a first-use hand rig during first roll.

## Primary references and repository applicability

- [Khronos glTF 2.0 specification](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html): skins/joint attributes, inverse bind transforms and TRS animation; our rigid single-weight schema stays within the standard. glTF stores animation samples, not semantic game combat clocks.
- [Three.js r180 SkinnedMesh](https://github.com/mrdoob/three.js/blob/r180/src/objects/SkinnedMesh.js): attached bind mode, deformed vertex evaluation, animated bounds; actual runtime version verified.
- [Blender Child Of constraint](https://docs.blender.org/manual/en/4.2/animation/constraints/relationship/child_of.html): authoring parent-transfer with inverse offset can preserve pose on handoff. Blender constraints should be baked to exported TRS for review; runtime retains authored authoritative socket state rather than importing opaque editor constraints.
- [GameRig](https://github.com/Arminando/GameRig): game-friendly deform hierarchy and scale strategy built on Rigify; maintainer lists compatibility target 4.5.4 LTS/5.0, while current host has Blender 4.3.2. GPL-2.0, not installed, not copied into runtime. Native small rigid hand armature fits this mechanical pilot and existing original source without dependency.
- [Blender procedural animation skill](https://github.com/remi-kailli/blender-procedural-animation-skill): useful process pattern is separately held hand/contact specialist and golden-pose review before motion, with independent frame evidence. This film workflow does not replace current fixed-clock game logic or runtime constraints; no code copied.

## Reproduction (separate checkout only)

Copy the pilot Python files into an isolated copy's art-tools/roster directory; they write distinct praetor-hand-pilot / praetor-hand-rigid-pilot GLB and Blender files under dist/roster. Run Blender headless with two CPU threads:
```
blender -b -t 2 -P art-tools/roster/praetor-hand-pilot.py
blender -b -t 2 -P art-tools/roster/praetor-hand-rigid-pilot.py
```
Copy the QA mjs files to the isolated project root (they import its actual vendored engine). Provide explicit pilot GLB path:
```
node audit-praetor-hand-pilot-export.mjs dist/roster/praetor-hand-pilot.glb
node audit-praetor-hand-pilot-export.mjs dist/roster/praetor-hand-rigid-pilot.glb
node audit-praetor-hand-pilot-reparent.mjs dist/roster/praetor-hand-pilot.glb
node audit-praetor-hand-pilot-bounds.mjs dist/roster/praetor-hand-pilot.glb
```
Source/PBR material structure is original project authored. These are next-version off-line research assets, not served under the live production asset manifest.

### Additional skin-aware tier feasibility proof

A separate offline script appends new vertex/index data for **only** the four prototype hand skin meshes, splitting each rigid triangle along its longest edge. Existing original glTF accessors, bufferViews, animation/skin/inverse bind/node/material metadata preserved verbatim; all three original face vertices must have the same rigid bone, and generated midpoint COPIES its joint index and one-hot weight rather than interpolating indices. Position/normal/UV use ordinary geometry interpolation. Hand triangles exactly 1,188 → 2,376, rest hand vertices 2,198 → 3,020; source proof GLB 2,322,416 → 2,497,056 bytes (append-only proof keeps old buffers). No new silhouette or texture detail; this is numerical feasibility, not a visual high-detail tier.

Actual Three.js r180 GLTFLoader + frozen original body-pivot reparent + both true animation proof clips, 121 sampled frames while body gait varies: 365,420 original/deformed midpoint comparisons. Old vertices error exactly 0, new midpoint maximum distance from average of the two actual deformed endpoints 1.581e−8m. Thus this rigid-weight subset supports an exact skin-aware in-plane detail pass without changing its motion. Full asset tier builder still needs production engineering (compact buffer rewrite, authored geometry quality, validated mixed influences, matching skeleton/source schema). The existing frozen detail-build is not modified or bypassed in production.

Reproduce only against the isolated hand skin proof GLB:
```
node research-rigid-hand-skin-lod-pilot.mjs dist/roster/praetor-hand-pilot.glb dist/roster/praetor-hand-skin-lod-pilot.glb
node audit-rigid-hand-skin-lod-pilot.mjs dist/roster/praetor-hand-pilot.glb dist/roster/praetor-hand-skin-lod-pilot.glb
```
