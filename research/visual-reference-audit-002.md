# Visual-reference audit (0.0.2) — 2026-12-23

**Status: in progress; visual acceptance has not been granted.** Review window 17:41–18:41 UTC. No release or version change.

## Reviewed snapshots

- Eclipse Crucible: [4e4b5255](https://github.com/Juc3/iron-arena/commit/4e4b5255b15e10fdc23e4e5e7b93b3382c9c48a4), staged tree `6ff18c99a024c2760b4dcdddbd942010fa25c74d`.
- Effects Lab: [5d0880db](https://github.com/Juc3/iron-arena/commit/5d0880db79696bd7dacdd4256db79acc3f0bc8e0), staged tree `9937e0dd7a799caeeacfda6df67dcded8492b354`.
- [Selected Eclipse concept](../concept-art/coliseum/README.md) is the art target; a supplied short effects-reel reference is the motion/look target, retained privately rather than redistributing the reel.

## Initial independent finding: visual acceptance failed

1. **Architecture:** prior geometry audit proved ground clearance and seam correctness but not visual richness. Against the selected concept, prior offline geometry pictures show sparse thin upper arches, repetitive smooth rectangular surfaces, a small flat gate rather than a recessed monumental portal, low-contrast stairs and floor. The chosen concept's heavy masonry structure, silhouette, deep layered detail, and warm fire against cool wet masonry are not established by triangle counts.
2. **Effects:** the actual short reference reel has varied dense volumetric-looking flame, ice/crystal expansion, articulated lightning, smoke, tornadic swirls and shield forms. Existing independent test counts drawables, resource identities, transforms, buffer finiteness, lifetime and depth states. It does not inspect pixels or measure whether those silhouettes are legible at gameplay scale. A visible node is not necessarily a visible or convincing effect.
3. **Material readiness:** `dist/game.js` gates streamed texture and HDR work behind low-motion/idle or Debug and services armor before floor before graphics. EGL/browser baseline verification is underway. An active player can remain in neutral placeholders until an idle window; this is a plausible contributor, not a confirmed device-specific cause.
4. **Validation limitation:** the hosted private page reaches sign-in in the cloud browser; the existing hosted Effects screenshot displays a WebGL 2 fallback screen. We will not substitute deployment success or that screenshot for playable visual proof. The local renderer/device emulation must be labeled accurately; physical iPhone verification remains outstanding.

## Acceptance gates

- Capture the real runtime at matching reference-facing composition and default isometric gameplay scale, where available; use same camera, lighting and resolution for before/after. Clearly label offline geometry/material proxies.
- A reviewer who did not author the candidate independently compares massing, silhouette, weathered materials, recessed detail, light contrast and readability. Require each priority visual defect to be substantially improved, not merely an increase in polygons.
- Test effect peak and trajectory (windup, contact, fade) at actual gameplay zoom, on both bright and night backgrounds; compare reference morphology, brightness, layered motion, and distinct silhouettes. Confirm effect remains attached to intended target/weapon, no cue obstruction or accidental gameplay change.
- Test texture readiness from cold start, active input before idle and after asset delay; errors/fallbacks must be observable. Preserve gameplay and the 60 Hz authoritative simulation, Max graphics preference, control layouts, cooldowns and effect timing.
- Record browser/runtime status, exact commits, visual evidence, functional/performance tests, and remaining device gaps; no candidate gets a fidelity claim or release just from a passing numerical test.

## Technical sources reviewed

- [Three.js MeshStandardMaterial](https://threejs.org/docs/pages/MeshStandardMaterial.html): independent surface maps must be aligned and appropriate to scale.
- [Blender bevel modifier](https://docs.blender.org/manual/en/4.0/modeling/modifiers/generate/bevel.html): authored edge shaping can create real highlight and silhouette detail.
- [Poly Haven stone brick wall 001](https://polyhaven.com/a/stone_brick_wall_001), [castle brick 01](https://polyhaven.com/a/castle_brick_01): CC0 candidate PBR material sources; list only actual licensed assets in the final provenance record.
- [Epic Niagara flipbook baking](https://dev.epicgames.com/documentation/en-us/unreal-engine/niagara-flipbook-baker-quick-start-guide-in-unreal-engine) and [smoke/fire sprite material](https://dev.epicgames.com/community/learning/tutorials/VEvX/unreal-engine-niagara-examples-pack-smoke-and-fire-sprites-material): reference for dense baked animation layers with bounded real-time emission.

## Reproduced in an actual WebGL engine — 17:50 UTC checkpoint

A real local Linux WebKitGTK browser at 390 × 844 rendered the unmodified Eclipse snapshot. The floor visibly lacks stone joints at the default view; a separate session reproduced the same appearance. Actual rendering did report one invalid-program warning; cinematic post reported inactive, reason under investigation. At the first interactive frame, the instrumented exact runtime reports 1/6 armor maps, 0/4 floor maps, 0/4 masonry detail, HDR waiting. No device FPS is inferred from this overloaded software renderer.

Independent deterministic integrated replay then held ordinary movement around a square for eight simulation seconds after all assets were available: map uploads remained 1/6 armor, 0/4 floor, 0/4 masonry; HDR had not attempted loading. After two seconds idle, the remaining 6/4/4 maps hydrated. This proves a real startup/active-play starvation issue, independently of material quality. An isolated candidate is testing bounded pre-interactive readiness with paced uploads and explicit fallback reporting.

At spawn (0, -7), the actual orthographic projection kept the main gate center outside the viewport at all 72 sampled yaw angles per zoom (80/100/145), in portrait 390×844, landscape 844×390, and portrait 430×932, i.e. 0/648 samples. The 390px default view covers 9.6m horizontally, against the 36m playable diameter. A cinematic concept-wide picture is not the default gameplay composition. Arena review will therefore require a separate near-gate/wide shot and a material close-up at default play scale; gameplay framing is not silently changed.

## Critical shader failure reproduced

Exact production WebKit compiler log: `ERROR: 0:162: 'luminance' : function already has a body; function must have same parameter qualifiers`. The cinematic output shader defines its own `luminance(vec3)` helper, duplicating a Three.js injected common helper. The first actual WebKit frame reported post inactive even though Maximum cinematic settings were enabled. This is a genuine integrated shader failure missed by prior isolated GLES swatch tests; the failure is not merely a performance budget decision. Candidate renames the custom helper and independently tests full production shader compilation/rendering and active bloom. It must be re-reviewed at actual gameplay size before tuning effects intensity against a working post stack.

Re-ran eight baseline functional suites (independent arena, independent effects, maximum cadence, analog gait, touch, camera zoom, run-wind, stamina). All passed while the visual failure and shader collision were reproduced. This proves those suites are useful functional contracts, not substitutes for actual rendering or visual acceptance.

## Critical texture upload failure independently proved

Actual WebKit later emitted `INVALID_VALUE: glTexSubImage2DRobustANGLE: Offset overflows texture dimensions`. The loader replaces already-used neutral 2×2 image data with larger 1K source images without rebuilding immutable GPU storage. [Three.js Texture documentation](https://threejs.org/docs/pages/Texture.html) explicitly states that after initial use texture dimensions cannot change; [WebGLRenderer.initTexture](https://threejs.org/docs/pages/WebGLRenderer.html) supports preloading.

Independent minimal replay using the exact vendored renderer and real WebKit graphics: first render 2×2 gray (all four test quadrants [128,128,128]); direct swap to 32×32 checkerboard + needsUpdate → GL error 1281, all pixels still gray. Disposal/reinitialization or a fresh Texture → zero error and correct red/green checkerboard pixels, one texture in use. The full baseline later reports floor/masonry 4/4 but still emits overflow errors: the previous readiness counter was not proof of GPU content. Candidate patches all relevant streaming dimension changes, plus bounded readiness before interaction, and will be checked by actual pixels and zero upload errors. Heavy assets that start with no GPU image and only populate on the first successful load are distinct; Arcana's eagerly rendered lower-resolution fallback requires protection.

## Candidate iteration 2 — actual WebGL verification, not visual acceptance

- Actual first-frame 390×844 WebKit now shows properly textured stone rather than featureless blue-gray. Scanned color/normal/ARM floor maps were bound before the first visible frame; post is active with four additional passes, 390×844 HDR target and 98×211 bloom, zero failed shader diagnostics on that frame. Architecture/armor streaming remains deliberately bounded; late upload/rebinding is independently exercised.
- Full real baseline after 8.246 simulated seconds (frame 133) still showed the smooth floor even though UI claimed 1024px basalt, all 6 armor/4 floor/4 masonry, measured night HDR. This rules out simply needing to idle. Corrected real WebGL delayed-asset fixture using exact actual modules proves: Arcana 128→1024/192×64→1536×512 and armor 1→1024 originally GL1281 with unchanged fallback pixels; replacement/reinitialization yields correct loaded pixels, zero GL errors and stable texture count. Heavy starts with an unallocated Texture before successful decode/mount, a distinct path.
- In a matched real Arc Moths cast at .15s, enemy health fell 85→73 in both versions. Prior build showed nearly invisible floor circles and thin upright spikes. Candidate 2 restored visible glow but remained white upright needles rather than the reference's low blue-violet branching wisps. **Rejected** on morphology; iteration 3 reduces height, adds lower splayed branches and moves the visible mantle toward saturated blue-violet. Candidate 2 Cinder Halo flames visibly improved over thin wire-fence lines, but repeating vertical tongues were flagged for irregular shape and smoke refinement; iteration 4 explores this without new draw calls.
- Arena iteration 2 includes real photographic aligned PBR maps and structural massing corrections within the original 125k environment triangle ceiling (124,812 including horizon/fixtures, 70 scene draws; 1,280 actor rays unobscured). This is not final quality: first screenshot still appears too pale/icy next to dark wet concept. An independent judge requests darker slate, stronger warm/cool separation, readable inlays, less regular patterning, and meaningful sentinel detailing. Alternate sentinel candidate and additional material pass remain isolated.

## Cross-audit decision: reject whole-bay cutaway candidate

A proposed sector-based cutaway hid complete angular bays to avoid side fragment shards. Its mathematical test reported all 1,280 actor rays visible, but actual matched landscape WebKit shots showed the *entire back wall disappear*, leaving only the floor and floating light shafts. It fails visual continuity and the user's no-empty-map-edge direction. **Do not merge** that alternative. The current gameplay cutaway remains until a visually valid, conservative repair is independently demonstrated. This is precisely why a geometry or occlusion test alone cannot be the release gate.

Baseline v2 combined re-run: 107/109 existing commands passed; the two failures were explicit historical frozen architecture batch-count assertions (62 vs 55) in arena-layout and cinematic-lighting. The corresponding updated architecture needs a separate appropriate structural test retaining boundaries, seams, support, fixture and visibility criteria. It is not appropriate to silently weaken those gates or claim 109/109.
