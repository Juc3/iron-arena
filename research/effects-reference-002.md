# Iron Arena 0.0.2 — elemental VFX reference audit

## Reference direction

The supplied visual study was a short grid of animated elemental effects. Features worth capturing with original in-game art: white-hot centers, ragged orange flame edges, directional sparks and fading trails, raised blue ice facets, branching electrical strokes, green rising energy, violet void wisps, segmented translucent shields, pulsing floor rings and rotating wind ribbons. The recording is a visual benchmark, not a source asset or evidence of an asset license; its frames and audio are **not** included in this repository.

The initial sampled shader masks alone had clear silhouettes but looked too much like uniform neon line art. The second pass introduced bounded, raised, irregular faceted and wispy geometry to make elements read more distinctly under an isometric camera. The final frost accents are physically raised angular shards; fire uses hot uneven tongues; verdant effects use taller illuminated wisps; void uses low purple irregular motifs. Keep existing damage boundaries legible, rather than replacing precise rings with opaque particle clouds.

### Primary technical references

| Reference | Decision applied |
| --- | --- |
| [Three.js r180: particle custom buffer attributes](https://github.com/mrdoob/three.js/blob/r180/examples/webgl_buffergeometry_custom_attributes_particles.html) | Reusable typed-array particle positions and size/role attributes, local shader-driven fades; no per-cast geometry creation. |
| [Three.js InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html) | Batch repeated motif geometry, update transforms with `setMatrixAt` and upload flags, keep fixed pool capacity. |
| [Three.js BufferAttribute](https://threejs.org/docs/pages/BufferAttribute.html) | Select dynamic usage before first upload; reuse attribute arrays and signal actual changes. |
| [Three.js Material](https://threejs.org/docs/pages/Material.html) | For flat ribbons/rings/billboards, single-pass double-sided materials avoid the usual transparent front/back double draw. Transparent layers depth-test against scene geometry without writing occluding depth. |
| [Three.js transparency manual](https://threejs.org/manual/pages/transparency.html) | Separate opaque silhouettes from soft alpha effects and retain depth ordering. |
| [Apple WWDC20: Harness Apple GPUs with Metal](https://developer.apple.com/videos/play/wwdc2020/10602/) and [WWDC19: Delivering Optimized Metal Apps and Games](https://developer.apple.com/videos/play/wwdc2019/606/) | Minimize fragment overdraw and extra full-screen render passes; local effects avoid adding render targets. These are native GPU performance principles, not a claim this web game uses Metal directly. |
| [Arm: finding hidden mobile performance problems](https://developer.arm.com/community/arm-community-blogs/b/mobile-graphics-and-gaming-blog/posts/finding-and-fixing-hidden-performance-problems-in-mobile-games-with-arm-performance-studio) | Transparency and alpha-cutout can incur shading on overlapping pixels; a smaller draw count alone is not proof of improved FPS. |

The project already uses Three.js r180; an extra engine or particle package is unnecessary. The visual layer consumes existing authoritative spell and contact state, including the arena edge convention. It does not author damage, cooldown, movement or target logic. Particle effects remain local, prebuilt and bounded; there is no new framebuffer pass, dynamic lighting, source footage texture or new external dependency. Reduced Motion uses stationary contact rings, quieter spell particles, and simplified area boundaries.

## Independent validation

`node audit-effects-reference-independent.mjs` exercises effects using the real vendored Three.js scene graph across 30, 60 and 120 Hz, both ink settings, reduced/full motion, incoming/outgoing contacts, all weapon affinities, all six spell states, a near-edge field and repeated clearing. It checks finite transforms/vertex attributes, complete UVs on decorated materials, finite shader uniforms, depth-test contracts, bounded instance counts, state immutability and reuse of the fixed warmed geometry pool. It does not pretend to measure GPU performance.

Recorded comparison against the pre-overhaul baseline:

| Isolated fixture statistic | Baseline | Final |
| --- | ---: | ---: |
| Sampled frames | 112,623 | 112,623 |
| Explicit clear checks | 938 | 938 |
| Maximum nominal WebGL draws (counting two-sided transparency as two when applicable) | 28 | 14 |
| Reduced Motion maximum nominal draws | 24 | 10 |
| Stress-burst nominal draws | 18 | 12 |
| Maximum submitted vertex/index entries per sampled frame | 2,598 | 3,048 |
| Maximum simultaneous particle points | 6 | 32 |
| Renderable scene nodes | 39 | 39 |
| Prebuilt registered geometry slots, after theme warm-up | 39 mounted | 49 total slots |

This fixture uses only the three effect modules; it excludes the full game, weapon motion trails, other visual systems and post-processing passes. Values are deterministic ceilings in sampled scenarios, not iPhone benchmarks. Actual draw count depends on renderer state and visibility. More particles and fragment shading may still increase GPU load, so a physical device test is required.

`node research/graphics-audit/effects-elemental-export.mjs` exports the actual decorated Three.js basic shader with resolved vendor chunks. `python research/graphics-audit/effects-elemental-mesa.py` uses surfaceless Mesa GLES 3.2 llvmpipe to compile/link six distinct runtime shader variants (including points and the chained arena clipping/instancing/vertex-color material variants) and render 420 mask swatches: 14 shapes × 6 palettes × 5 states. All were nonblank; reduced-motion phase pairs were pixel-identical. The swatches are shader-only diagnostics, not 3D game imagery.

Cloud Chrome independently loaded the actual game entry page and rendered the Sunken Crown equipped at boot. A separate one-shot WebGL review used the final three effect modules, the actual raw Standard Praetor and Bell Rook GLBs, simple lighting/floor, and twelve fixed 390×300 isometric-camera samples. This verified visible frost shards, fire/green wisps, void tint, electric trails, molten sector, segmented shield, directed bolt, hit effects, reduced-motion stripped accents and near-wall clipping. The raw models were not rig-posed, and the floor/camera were a diagnostic fixture rather than the arena. Renderer reported 14 shader programs and 94–99 total draws including 92 floor and raw-model baseline draws. No physical iPhone, human thumb responsiveness or stable full-game frame pacing has been verified here. Full-game browser interaction was limited by slow cloud renderer observations; mock-DOM integration and real GLB parsing provide separate behavior evidence.

Additional independent gates passed: 15 equipped catalog entries (ten melee relics, five cast-only focuses), 70 original family authority comparisons, 104 latest-intent selection cases, 3m rail drill behavior, retired legacy preference migration and both pickers, actual new default mount in entry fixture, Endless defeat/return, unchanged combat tempo, charged input and legacy spell casts. The AOE frame-equivalence sweep verified 135 cases / 46,560 frames / 360 events and left legacy visual pending state intact. Duplicate presentations: 366 states, 1,464 repeated draws, no redundant instance writes. All six existing spell protocol controls retain the known authoritative behavior.

## Next visual iteration

The final effects are closer in shape language and more readable than the old placeholder glyphs. They remain intentionally stylized and compact; they are not a one-to-one copy of the source demonstration or physically volumetric VFX. On a physical iPhone, compare the bright core and irregular silhouette against actual arena floor contrast, assess overdraw under repeated hits and simultaneous abilities, and adjust density only if sustained performance and warning readability permit. Avoid changing damaging field radius or duration to make the effects look larger.
