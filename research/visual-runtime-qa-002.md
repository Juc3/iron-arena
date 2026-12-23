# Iron Arena — Exact Runtime Audit
**December 23, 2026 · Web release candidate**

## What the live-looking build was actually doing

Independent browser rendering reproduced the visual complaint even with Maximum Detail selected:

1. **The cinematic shader did not compile.** A local luminance function conflicted with Three.js's shader library. The browser silently used the fallback rendering path rather than cinematic post-processing.
2. **Materials did not reliably reach the GPU.** Decoded high-resolution images replaced already-uploaded tiny placeholder textures without reallocating GPU storage. WebGL rejected those uploads; pixel readback confirmed some surfaces remained flat.
3. **Moving before idle could starve materials.** In the exact startup replay, ordinary movement delayed armor and arena texture changes. The higher-quality setting alone was not proof those images were displayed.
4. **Five Cel armor panels could not draw.** Their final positions and colors contained more vertices than their normal buffers. Actual WebGL rejected all five panel draws. Rebuilding the normals after adding the decoration fixed the buffer sizes and restored the visible panels.

The candidate corrects these rendering faults, uses bounded texture preparation, and continues decoded surface uploads in a fair queue when safe. Heavy HDR uploads remain out of movement/attack/roll windows.

## Exact final candidate verification

A separate native WebKit browser with actual WebGL2/software GPU rendered the exact frozen final runtime. The test captured real gameplay composite frames, checked shader programs and trapped draw-call errors. Repeated software rendering was skipped only between checkpoints; authoritative game simulation and input paths remained unchanged.

| Check | Observed result |
|---|---|
| Maximum Detail cold startup | 200 reserve; cinematic post active (4 passes); all six armor maps and four floor surface maps ready; four of nine architecture maps ready |
| First immediate dodge | 175 reserve; actual roll rendered and recovered; no new surface uploads mid-roll or trapped GL errors |
| Settled gameplay | All 19 surface bindings and measured night HDR ready by 2.41 simulation seconds; no invalid shader programs or draw errors |
| Auto target lock | Bell Rook locked through gameplay; red ground ring retained |
| Cel style | Five authored armor panels and two silhouette draws; no shader or draw errors |
| Return to Original | Four-pass cinematic renderer resumed |
| Real melee input | Sunken Crown sweep hit Bell Rook: 85 → 57 enemy HP; 100 player HP; 183 reserve; actual impact effect emitted and rendered |
| Attribute sweep | No undersized per-vertex attributes across 368 meshes / 336 distinct geometries at the tested Cel and combat checkpoints |
| Camera pointer hold/drag | Trusted native mouse pointer and capture: vertical zoom 100→127 with no tilt/yaw; horizontal yaw change with zoom unchanged |
| Missed orientation events | Deliberately suppressed six orientation-related notifications while resizing real viewport portrait→landscape→portrait; held input cleared, renderer dimensions match, all eight controls visible and inside both viewports, no GL draw errors |

A prior integrated candidate's native checks also covered portrait/landscape controls, vertical camera keyboard zoom, running/contrail, second roll, Sparks, all five art styles, and three sequential Arcana equipment changes. A dedicated late-texture test confirmed actual GPU pixels changed after upload for both a material and its clone, rather than merely reporting the decoded image dimensions.

## Important limits

- Native WebKit software-GPU evidence is stronger than source-only or simulated scene tests, **but is not a physical iPhone performance result**.
- The final cold first actual frame took about 51 seconds on this software renderer; all maps and night lighting were present at the subsequent checkpoint about 10 wall-clock seconds later. That reflects the CPU rendering environment and shader compilation, not a predicted phone load time. The startup deadline is intentionally bounded; on a slow device some materials can still finish after the first visible frame.
- No 120 Hz frame-rate, thermal, iPhone touch or memory guarantee is made. The GPU-ready checks are correctness evidence. Camera pointer testing used actual trusted desktop mouse input, while the touch capability and missing orientation event delivery were intentionally emulated; that is not a physical iPhone gesture test.
- An actual hit and its emitted effect verify the mechanics-to-render path. The aesthetic score for each effect must come from the separately staged reference comparisons, not this single combat frame.
- Higher-quality textures still carry real memory cost. The thirteen photo/metal texture files total about 8.75 MiB encoded; a rough uncompressed RGBA8/full-mipmap estimate is 65.33 MiB before other game resources. Future compression work should preserve the image resolution and verify normal/roughness fidelity, not simply reduce visual quality. The official [Three.js KTX2Loader](https://threejs.org/docs/pages/KTX2Loader.html) and [Basis Universal codec](https://github.com/BinomialLLC/basis_universal) are candidates for a separate device-tested experiment.

**Result:** the independently reproduced rendering and texture faults are fixed in the exact tested candidate, including the inherited Cel draw failure. A physical-phone playtest remains the final device-specific quality gate.
