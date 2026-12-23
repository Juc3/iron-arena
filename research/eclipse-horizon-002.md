# Eclipse Crucible — distant architecture and atmosphere

The chosen concept has a dark blue/silver Roman-mechanical ruin with tungsten-orange furnace openings and distant layered monumental structures. The exterior was re-authored as an industrial citadel, not a change to the playable arena, lock or camera. The layered horizon consists of 19 stepped factory-fortresses, foundations, vertical metal ribs, broken coronas, taller chimney/tower silhouettes, and 65 fogged furnace apertures. They follow the concept's architecture and palette; this is original procedural scenery, not extracted concept pixels.

## Relevant technical primary sources

- [Three.js InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html): instance a geometry/material pair for repeated transforms instead of requesting one draw per building component. Production uses precomputed bounds and just four static prop batches plus continuous ground. The glowing apertures repurpose a prior static shape batch so the total does not increase.
- [Three.js MeshStandardMaterial](https://threejs.org/docs/pages/MeshStandardMaterial.html): standard PBR emission for furnace surfaces, with fog still enabled. The apertures are not light emitters and do not add shader light-count variants or shadow passes. Existing local arena lights remain unchanged.
- [Three.js FogExp2](https://threejs.org/docs/pages/FogExp2.html): atmospheric depth fades far structures faster while remaining clear near the player. Keep weather preset authority over fog. Existing night HDR and the Moonlit Night preset are the recommended default; avoid hiding actual character animation with the darkest midnight preset. Other weather remains selectable.

## Exact focused validation

- 446 static props, 9,304 triangles including terrain, 5 batches total. Existing budgets (<450 props, <10,500 triangles, ≤5 batches) still pass. No collisions, runtime updates, lights or shadows are introduced.
- All 65 actual emissive window meshes intersect their facade; repeated builds have exact instance matrices and colors, all props remain outside 24 m radius.
- Same 512 m continuous terrain radius and direct actual seam sampling. Basalt color/normal/roughness maps share identity between court disk and exterior, with exactly one world UV repeat per 4 m; 320 exact atlas raycast probes include 192 direct court/horizon overlap probes. Ground underlap remains 1.5 cm lower at the court; no z-fight. 640 ground probes and 269,568 reachable isometric screen-corner probes pass (max ground radius 155.54 m, available apothem 511.61 m).
- Existing 10 arch seats ≥2.6 cm and four supported gantries ≥2.5 cm pass the separating-axis overlap gate.
- `audit-arena-horizon.mjs` and `audit-eclipse-horizon.mjs` both pass. The latter also checks real geometry extents and deterministic scene reconstruction. The optional browser fixture is not counted as passed on this cloud computer: the local Chromium executable is absent. Physical iPhone performance is not verified. The ordinary isometric landscape view favors combat and can crop the distant high skyline; portrait, wide paired view and orbit show more of it. Do not advertise the selected cinematic concept angle as the ordinary gameplay view.
