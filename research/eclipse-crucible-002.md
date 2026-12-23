# Eclipse Crucible — selected environment direction

Owner selected [Concept 2, Eclipse Crucible](https://github.com/Juc3/iron-arena/blob/main/concept-art/coliseum/02-eclipse-crucible.webp) on 2026-12-23. This is a visual target, not a claim that an image is a 3D model. The new environment is a separate playable scene using the exact latest Effects Lab movement/combat baseline, with no scale, hit-shape, enemy AI, reserve, joystick, camera, orientation, or frame-clock changes. Default sky changes only when no explicit preference exists.

## Design

- Moonlit volcanic cupola: original dark stone arkades and stepped cavea, worn steel ribs, warm recessed furnace gates, two massive grounded mechanical sentinel statues, paired visible hoists and anchored suspension details. No gameplay colliders added and no foreground-wall changes to the gameplay camera contract. Architecture lives outside the 18m ring.
- Original 1024px wet-basalt textures, world-tiled in 4m squares, normal and roughness maps, hand-designed sunwheel/laurel/radial drainage, all flush and non-emitting. Neutral placeholders keep shader bindings stable during asynchronous upload. Floor assets and generator reside in dist/lighting and art-tools.
- Horizon uses a continuous terrain underlap with the exact floor map and UV density; original ruins and tower/industrial silhouettes use instanced batches and subtle emission, not extra lights, to keep the world visually coherent and distant edge hidden. See [horizon design](eclipse-horizon-002.md).
- All 11 weather presets remain. Existing Moonlit Night uses the blue-silver directional key, night HDR probe and warm gallery pool light without permanently forcing the much darker Foundry Midnight preset. No claim of true ray-tracing or performance on physical phone.

## Technical references

[Three.js InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html), [MeshStandardMaterial](https://threejs.org/docs/pages/MeshStandardMaterial.html), [FogExp2](https://threejs.org/docs/pages/FogExp2.html). Existing Poly Haven Stone Block Wall masonry maps are CC0 (attribution in dist/roster/environment/SOURCES.md); all new geometry and floor maps are original. No proprietary assets copied from any commercial game.

## Tests

Initial integrated entry and PBR checks passed using actual Three.js asset loading and mocked render/input. Final full-suite and visual checks will be recorded after freeze. Existing builds and main gameplay are unchanged.

## Final geometry and integrated refinements

Initial independent review caught a real radial wedge seam up to 0.125 m and eight unsupported inherited lamp brackets. The final exact-tangent sector geometry closes 564 neighboring wedge pairs (2,256 transformed vertices; maximum separation 0.00000198 m) and places 20 seated seam piers. The eight arc lamps are mounted on real iron standards using the existing housing batch. 55 arena batches, 2,617 instances, 98,540 main triangles and 33,140 shadow triangles; 234,364 vertices examined. Raised solid geometry retains clearance beyond radius 18.464 m. Floor four batches / 6,712 triangles, maximum raised mark +0.009 m, no emissive warning colors. Exterior five batches / 9,304 triangles, no new physical lights or shadow passes. Independent revised world QA includes 1,280 camera/actor/lock visibility probes, 240 floor and 120 seam samples, and 56 lamp seat/link checks. The original concept-wide shot is not reproduced by the close default gameplay camera; zoom/orbit retain original framing logic.

The separate visual run refinement was integrated unchanged after its full-cycle comparison: see [run cycle](run-cycle-refinement-002.md). Game speed, costs, 200 stamina and physics remain unchanged. Old/new actual model offline pose renders were reviewed; actual hosted WebGL and physical device quality are separate checks.
