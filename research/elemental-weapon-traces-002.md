# Elemental mounted trails · Effects Lab 0.0.2

Aim: make the existing optional visual sampling of active fictional melee animations easier to see, with a color-matched bright crest and tapered wake; a miss should leave a swing trail only, never an impact cue. No weapon timing, range, pose, movement, damage, input, or spell behavior changes.

## Technical research

* Three.js r180 [BufferAttribute implementation](https://github.com/mrdoob/three.js/blob/r180/src/core/BufferAttribute.js) and [WebGLAttributes implementation](https://github.com/mrdoob/three.js/blob/r180/src/renderers/webgl/WebGLAttributes.js): fixed-size, dynamic attributes allow data updates without rebuilding buffers; changing a buffer's byte length is unsupported by the WebGL attribute updater. Keep the original bounded ring history and fixed indexed geometry.
* Three.js [Material documentation](https://threejs.org/docs/pages/Material.html): transparent materials use alpha composition and can be depth-tested while not writing depth; forceSinglePass prevents a two-sided transparent object from being drawn separately for each face. Use one transparent strip per rendered hand with depth testing and no additional postprocessing pass.
* Three.js r180 [BufferGeometry implementation](https://github.com/mrdoob/three.js/blob/r180/src/core/BufferGeometry.js): restrict the draw range to the populated history. The five cross-strip columns are indexed and interpolated, not separate stacked meshes.

## Decisions and constraints

1. Ten melee relics have two verified vertex-space stations measured on their exact authored mesh. Named nodes let Rift Talons follow the moving facet, rather than old family geometry. The paired root already mirrors the authored model. Five cast-only foci do not draw a melee trail.
2. Eight chronological samples per hand at most, five columns per sample. Transparent dark edge, saturated wake, and white-hot crest derive from the same equipment palette as the elemental spell/contact system. The older wake narrows and fades. Cel mode quantizes opacity. The leading sample remains attached to the actual mounted art.
3. Active presentation only. No new impacts on misses, no predictive path, no contact events from the trace system. Windup/recovery, interrupted frames, rolls, move/equipment transitions, large discontinuities, blur/visibility loss, paused/hidden models, and reduced motion clear the strip. Explicitly saved Weapon traces = off remains respected; new/default sessions enable the visual option.
4. One draw per hand, 112-triangle theoretical cap with no extra renderer pass. Fixed two indexed geometry buffers and their histories are allocated once; no texture or dynamic light allocation. Legacy family stations remain solely for internal animation regression compatibility.

## Verification

Expanded the existing entry in npm test, `node audit-forge-motion-trace.mjs`, to include all 30 authored melee relic actions as well as the prior 15 internal family movements. Three game speeds and two render cadences, both visual modes. Verify exact vertex endpoints, crest colors, taper, draw/alpha bounds, stale-state clearing, focus exclusion, and missing/mismatched mount behavior. Actual GPU output and mobile performance are not established by these Node Three.js geometry and lifecycle checks; further physical iPhone and real visual comparison are still required.

Measured on December 23, 2026 UTC: 270 cases, 9,705 pose frames, 1,601 visible trace frames; every tested action/tempo/cadence emitted a trail. New relic station maximum nearest-vertex error 0.57 micrometers in modeled game units; maximum newest endpoint drift 11.69 mm (stationary sample reuse tolerance is 12 mm); peak alpha 0.356, peak two draws and 96 triangles. Node trace update averaged 0.0059 ms in the final focused run. Wall-clock CPU timing is machine/load dependent and is not a phone/GPU benchmark.
