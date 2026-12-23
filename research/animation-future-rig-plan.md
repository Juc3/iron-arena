# Next animation and rig direction after the two-hour swarm

This is a retained engineering proposal, not a claim that the current release contains new geometry or a request to change its version. Keep the verified build separate. Three.js r180 and original segmented Blender-authored rigid assets remain the runtime basis. The next improvement should make motion visibly expressive by expanding useful articulated degrees of freedom, rather than piling smoothing onto already-constrained joints.

## Why geometry-aware rig authoring is next

Praetor currently has hips, torso, head, paired shoulders/elbows and thighs/knees/ankles. A rigid plate cluster forms the chest and shoulders are directly parented to it. Exact external prop stations couple to analytic two-bone arm IK; world-space sole anchors handle support. These are strengths for a mechanical character, but the large chest and cuff shapes restrict feasible crossed-arm poses. Passing sampled grip/prop-contact checks does not prove that all nonadjacent body surfaces are disjoint.

Independent diagnostic: Cross Cut/Cross Thread retain four sampled right cuff/base-metal interference cases in each of Standard and Ultra (624 transformed pose probes per tier). Broad bend-plane search eliminated sampled prop crossings and cut occupied forearm/body volume counts over half, but introduced new pair-at-frame occurrences. Narrow cuff displacement with transported bend plane almost preserved body volume and passed prop checks, but higher-detail Ultra found a new ivory witness-mark pair in moving poses. Both were correctly rejected under the strict gate. Shear received a successful pre-contact path correction, and body-volume counts fell about 59%, but some overlap remains. Other occupied support-arm/body self-interference findings are distinct from hand station and prop working-face tests. Consult exact final body-volume audits before selecting another candidate.

A more expressive rig should resolve the geometric cause of these bottlenecks, not replace the current solver with a black-box human animation library.

## Proposed rig v2 contract

| Layer | Proposed change | Why | Acceptance |
|---|---|---|---|
| Structural hierarchy | Explicit clavicle/shoulder carriage L/R, lower waist and upper thorax articulation, neck base; preserve semantic grips and foot anchors | Separate chest reach/turn from arm bend, allow shoulder assembly articulation without collapsing plates | Stable graph/ranges, rest geometry and no new nonadjacent material-pair intersections |
| Forearm/hand | Distinct rigid cuff, wrist swivel, palm and optional stylized finger groups; model couplings/bellows/gap caps | Preserve mechanical body identity; handle station stays fixed while elbow and wrist articulate | Actual grip error ≤3mm, no unintended contacts or duplicated unbounded meshes |
| Leg assembly | Toe rocker/foot plate where useful; preserve world support anchors and lower-socket carriage | Grounding matters more than exaggerating stride | Gait/reversal/turn/roll tests no worse, both tiers actual boot contact |
| Authoring controls | Blender rig with virtual handle/support empties, sole targets and separate poles; constraints in authoring and review | Pose extremes intentionally rather than tuning hidden raw angles | Editable source, stable exported TRS/names, independent transform/key tests |
| Mechanical linkage | Piston shafts retain measured endpoint connections; cable/bellows follow local joint state, not independent decorative clock | Moving parts read as coherent mechanisms | Actual linkage continuity, no new per-frame allocations, clear close-up |
| Geometry tiers | One semantic source rig with controlled subdivision/surface detail | Same anchors and joints at Standard/Ultra, no higher-tier hidden clipping | Every pose gate on both real files; never infer Ultra from Standard |

Fully deformable human skin is not mandatory. A hybrid rigid shell with flexible seals/cables/bellows best suits the original robot. A separate skinned character route would need its own asset, license and mobile budget.

## Blender workflow

1. Retain the current art-tools/motion-review and exact source revision in each export. It reproduces real fixed60 runtime pose keys in editable offline scenes. Verified Shear variant2 review: 7,150 transforms, component errors below 1e-6, exact hit eligibility markers. This is reference material rather than unconstrained baked runtime motion.
2. Stage an original Blender file with rest-pose model collections, semantic meta-rig, named virtual drive targets and allowed-contact data. Separate authoring controls from exported visible nodes. Use inspected Blender scripting/MCP for reproducible export and render review, not as a live game dependency.
3. Compose whole-body silhouette, preparation and recovery of each original action identity at fixed virtual prop anchors. Review 15 base actions and links/charges in actual game zoom and close side/front/rear. Original fictional animation only; source references establish visual principles rather than copied proprietary clips.
4. Export a small control-track library and rig metadata. Preserve fixed simulation and final runtime contact solves. Native baked clips remain review-only unless post-solve grip/sole tests prove equivalence; the tested bake-only route drifted hand stations beyond 3mm even though key samples were exact.
5. Compare both display-tier geometries using local-space BVHs and volume probes. Explicitly classify allowed adjacent mechanical joins and intended grasp contacts. Record exact material pair/pose/variant/tempo for nonadjacent contacts; new pairs or worse existing pair counts fail strict holdout even if total counts drop.
6. Use constrained pose search offline on actual geometry with temporal continuity and fixed anchors. Prefer a small authored control curve over an expensive runtime collision/ML solve. If contact and geometry cannot both be satisfied, revise the structural rig instead of weakening a gate.

## Runtime design

- Authoritative fixed60 simulation determines position, collision, action clock, hit eligibility, reserve, damage and enemy state.
- Grounded gait selects support/contact state and world anchors. Body pose applies bounded support transfer and action preparation.
- Hand targets and original body/prop layers sample authoritative phase, with non-contact visual variation and transition easing where measured.
- Apply analytic grip and foot contact IK last. Correct visual-only counterarm and mechanical linkage after contact solve while preserving anchors.
- Render immutable sampled pose; deterministic sub-tick interpolation only on tested fast, non-contact paths with phase-edge taper. Keep Reduced Motion.
- No runtime neural model, no engine migration, no GPU-only feature without evidence. Mesh BVH remains offline QA rather than a cost on each mobile render.

## Milestone gates

Every milestone retains immutable original/candidate hashes, same inputs and exact sampling scheme.

**Gameplay:** accepted input, action hit eligibility arrays, combo gates, roll distances/timing, resource, collision and enemy state exact unless user requests a balance change.

**Constraints:** occupied grip ≤3mm, support thresholds no worse, actual held prop orientation and two-hand stations exact at authored contact ticks. Strict no-new actual prop/body and nonadjacent body pair regressions in Standard and Ultra; compare per-frame pair count as well as totals. Vertex sample count is not collision depth.

**Continuity:** 100/115/125% tempo ×30/60/120Hz render sampling across all base/link/charge and presentation variants. Compare worst and per-case joint angle, elbow step, prop-tip step, phase join and anchored ankle metrics.

**Visual:** actual 390×844 and landscape game captures, default and maximum zoom, Steady/Detail. Compare body-only masked silhouette and full frame, native 24/30fps playback where practical. Distinct preparation/finish between same-family moves. Matched phase images supplement, not replace, native playback and human judgement.

**Cold roll/equip:** actual pre/first/transfer/mid/post composites, shader/program and geometry counters; no page/context errors. Test light and heavy families. Avoid new allocations or shader variants on first interaction. Browser emulator compatibility is not physical iPhone FPS.

**Physical iPhone:** use actual device and Safari Web Inspector rendering frame, CPU and allocation timelines; cold first roll, repeated attacks, Ultra download, weather, background/foreground. A 60Hz target implies 16.67ms budget, but device evidence is required for FPS/battery/thermal claims. Record median/p95, stalls >100ms, context losses and prolonged-play degradation, not simply average FPS.

## Source and repository decisions

- [Blender official IK constraints](https://docs.blender.org/manual/en/dev/animation/constraints/tracking/ik_solver.html), [Rigify generated controls](https://docs.blender.org/manual/en/4.5/addons/rigging/rigify/rig_features.html): authoring principles for separate IK/FK/control layers. A meta-rig is an authoring tool, not automatic retarget replacement for rigid shells.
- [Blender glTF exporter](https://docs.blender.org/manual/en/latest/addons/scene_gltf2.html), [Khronos glTF specification](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html): stable hierarchy, node transforms and animation channels; extras allow versioned semantic joint/anchor data. Export named nodes and deterministic metadata.
- [Unity original Mecanim humanoid design](https://unity.com/blog/engine-platform/mecanim-humanoids), [Epic Full Body IK](https://dev.epicgames.com/documentation/unreal-engine/control-rig-full-body-ik-in-unreal-engine): separate chest/shoulder/arm chains, stiffness, preferred angles and effectors. Adapt concepts to current engine, no Unity/Unreal migration.
- [Contact-Aware Retargeting ICCV 2021](https://openaccess.thecvf.com/content/ICCV2021/papers/Villegas_Contact-Aware_Retargeting_of_Skinned_Motion_ICCV_2021_paper.pdf), [SIGGRAPH 2010 spatial relationships](https://www.research.ed.ac.uk/en/publications/spatial-relationship-preserving-character-motion-adaptation/), [Disney/ETH tangent-space control optimization](https://cgl.ethz.ch/publications/papers/paperCic19a.php), [MeshRet](https://github.com/abcyzj/MeshRet), [R2ET](https://github.com/Kebii/R2ET): preserve geometry and temporal relationships rather than only joint similarity. CUDA/trained retargeting work is an offline alternative requiring compatible rig/data, not claimed installed.
- [Three.js r180](https://github.com/mrdoob/three.js/tree/r180), [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh): actual runtime vendor and supplementary offline surface intersection probes. A neural generator is not necessary to fix named segmented rig constraints.
- Prior Blender MCP, procedural animation skill, GameRig, UniRig, HY-Motion, TripoSG/Stable Fast 3D, TRELLIS/Hunyuan and others remain triaged in the main ledger. Use appropriate licensed offline tools where they fit, not every repo as runtime dependency.
- [WebKit Timelines](https://webkit.org/web-inspector/timelines-tab/), [Rendering Frames Timeline](https://webkit.org/blog/3996/introducing-the-rendering-frames-timeline/), [CPU Timeline](https://webkit.org/blog/8993/cpu-timeline-in-web-inspector/), [memory debugger](https://webkit.org/blog/6425/memory-debugging-with-web-inspector/): next physical-device evidence.

## Suggested order

1. **Rig feasibility lab:** separated Praetor shoulder/clavicle and chest/waist prototype in an independent branch. Focus Cross troublesome active .3125/.325 and late occupied-arm body intersections first.
2. **High-risk families:** Cross, Anvil and Survey support-arm/body geometry, charge/roll/cast handoffs. Strict dual-tier matrix before migration.
3. **All-body movement transfer:** gait, ready, idle, reaction, 15 attacks and links/charges, native-speed and actual game framing; preserve gameplay.
4. **Character polish:** mechanical articulation, readability, high-quality material detail and mobile profiles; then adapt validated scheme to individual enemy moves. Separate asset tier from motion changes.
5. **Device/release:** physical iPhone, public changelog with adopted/rejected alternatives, user chooses release/version when satisfied.

The useful next win is not a larger animation count. It is a rig that supports a larger set of genuinely distinct, constrained, visible motions without exchanging prop clipping for body clipping.

## Additional Ultra topology feasibility (read-only)

The original Ultra authoring algorithm bisects the longest edge of each triangle independently, caching midpoints but not forcing adjacent faces to agree on whether to split a shared geometric edge. Lead diagnostic measured tens of thousands of topological boundary incidences resolving to exact midpoint T-junction trios. A T-junction is not proof of a physical surface hole, but it complicates robust geometry QA. Preserve user-requested exact2× while improving topological consistency.

For a closed oriented triangle manifold, each triangle is a node in the face-dual graph. Pair adjacent faces across chosen shared edges and split both faces along that edge. A perfect matching on the dual guarantees each triangle gets exactly one split; no hanging midpoint. [Petersen's theorem / MIT combinatorial lecture](https://math.mit.edu/~goemans/18438F09/OLD/lec3.pdf) covers bridgeless cubic graphs; [NetworkX blossom matching implementation/docs](https://networkx.org/documentation/stable/_modules/networkx/algorithms/matching.html) is a maintained offline algorithm alternative; [Blender BMesh subdivision API](https://docs.blender.org/api/current/bmesh.ops.html) is the official geometry-authoring route. Boundary and pre-existing nonmanifold cases need separate handling, not a theorem claim.

Independent read-only feasibility on actual Standard Praetor grouped by 13 original rigid nodes: initial installed-SciPy MILP found exact one split/face in six groups within limit; seven used exact-count balanced shared-edge fallback (uneven 0–3 splits per face). A deterministic alternating-path blossom component matcher then found a perfect assignment for all 299 dual islands, largest1,258 faces. Actual midpoint triangle construction 65,552→131,104, exactly one split for each face, independent-longest mismatched shared edge count18,886→0, grouped welded topology closed and oriented, area change5.55e−16m² and bounds0 at float64 representative positions. No asset file was written. Triangle normalized shape quality weighted mean .425 conforming vs .430 original and .490 independent-longest; unweighted matching is topology proof but not optimal tessellation quality.

Independent transformed GLB seam incidence all six original Standard files: no cross-material coincident geometric edges at1µm, Rook96 and Ray28 boundary incidences persist when grouped; remaining four closed. Thus primitive-local matching is simpler for current assets. The transition specialist independently validated exact matching on all64 Praetor primitives and299 components, using unsafe Float32 split-edge filtering and shape-aware matching; prefer that tested route with explicit attribute/UV/normal interpolation and boundary-aware dummy nodes for open enemy pieces. Future assets with true shared material seams may require rigid-group geometric shared-edge identity and separate per-primitive vertex attributes. Do not weld UV seams or modify original endpoints merely to align a midpoint. Compare exact-position and tolerance-weld identities, and inspect actual open surfaces rather than close legitimate holes blindly.

Retained scripts: audit-conforming-ultra-feasibility.py, audit-conforming-ultra-feasibility-milp.py, audit-material-seam-topology.py; compact source/summary conforming-ultra-research-summary.json. This is an offline next-pass design study, not a new Ultra release or claim of more silhouette detail. Component-aware collision occupancy and triangle-surface checks remain necessary even for closed oriented topology.

An additional concrete offline original Blender hand proof is retained in [next mechanical rig](animation-audits/next-mechanical-rig/NEXT-MECHANICAL-RIG.md). Original authored base 32,776 triangle/material/UV rest mesh was exported with twelve independent hand joints (two alternatives): rigid pivot version 84 primitives, rigid-weight skinned version 68 instead of original 64; zero unmatched rest triangles, actual Three.js max corner error ≤2.573e−8m, 48 real reparented gait/roll pose cases and171,072 actual hand corner samples preserve neutral original geometry. The current runtime derives cuff shells lazily from baked fingers, so migration requires hand/socket authoring, skin-aware actual vertex QA, bounds and tier schema rather than swapping a model blindly. Bind-pose bounds can miss deformed hand vertices by10.19mm in the tiny pilot; measure authored conservative envelope and actual device rendering. Pilot source/patches/tests/hashes are research only, no generated .blend/.glb included in startup assets or final runtime.
