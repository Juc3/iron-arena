# 0.0.2 · Foundry Midnight and Ink & Brass

## Visual decisions and sources

- [Gearbox's Borderlands 3 art-team breakdown](https://magazine.artstation.com/2019/09/gearbox-software-borderlands-3-art-blast/): use a clearly illustrated look with dark contours and surface marks, not a photographic grade with increased saturation. Iron Arena's patterns and shaders are original; no Borderlands assets were imported.
- [Three.js r180 direct-light shader](https://github.com/mrdoob/three.js/blob/r180/src/renderers/shaders/ShaderChunk/lights_physical_pars_fragment.glsl.js): the cel pass uses stepped lighting, retains weather/fog, and preserves the original physically based output when the style is disabled. Surface/world-space hatch strokes do not swim with the camera. Existing display geometry and shadow pass are reused.
- [Three.js spotlights](https://threejs.org/docs/pages/SpotLight.html) and [Three.js shadow costs](https://threejs.org/manual/pages/shadows.html): eight gallery fixtures sit outside the movement disc. Four draw real localized light with no extra shadow maps. The floor, boundaries, camera mechanics and combat remain unchanged.
- [GPU Gems 3: Volumetric Light Scattering](https://developer.nvidia.com/gpugems/gpugems3/part-ii-light-and-shadows/chapter-13-volumetric-light-scattering-post-process): use view-facing, depth-tested light ribbons with estimated optical thickness rather than a full-screen radial blur. Three instanced batches add local beams, glow and rough-floor sheen in the same world render. They are artistic approximations, not scene reflections, hardware ray tracing, or shadowed volumetric transport.

## Compare in Debug → Visuals

1. Choose **Cel-Shaded · Ink & Brass** and compare against **Original Foundry** using the same sky.
2. Select **Foundry Midnight** under **Time of day & world sky**. It lowers the moon, environmental lighting and soft fill without turning the arena black.
3. Compare **Beams & reflections** to **Direct lighting only** under **Lamp effects**. Actual lamp lighting stays on. Blue Hour and Moonlit Night have weaker effects. Steady reduces floor sheen and Reduce Motion stops the beam shimmer.

Core audits cover preset entry/exit, the effect toggle, fixture position, shadow-pass budget and the cold first-roll flow. Real WebGL checks do not establish physical iPhone performance.
