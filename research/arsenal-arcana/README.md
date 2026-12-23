# Arcana visual asset laboratory

Five **original fantasy game-art foci**, authored after approved generated concept sheets. The game uses actual indexed 3D meshes with sculpted forms, open negative spaces, separately named animated pieces, vertex colors, UV-mapped materials and matching grip roots. No model is an image billboard; image-derived details on the actual physical visual surfaces are intentionally local. Rear/underside details that were not depicted in the source art are original inferred constructions.

## Visual identities

| Focus | Concept identity | Runtime and rig contract |
|---|---|---|
| Glass Choir | Frosted aquamarine crescent in etched bronze, cabochon, dark stone handle | Rivet-family single visual focus; fixed grip origin; true open crescent and layered metal cradle |
| Cinder Orrery | Copper orbit bands surrounding a small contained fiery amber globe, ivory chalice | Rivet-family single visual focus; separate named orbits and core animate from fixed local pivots |
| Null Canticle | Ivory and dark hooked horns, violet suspended faceted crystal, black/ivory staff | Survey-family two-hand grip, support station unchanged; rotating crystal group |
| Sable Codex | Layered black-stone leaves, brass fittings and orange incantation glyphs | Aegis-family magical floating book; physical bowed stack offset forward without a dummy grasp handle |
| Thunder Reliquary | Paired differently sized cobalt globes with structural bronze bands, ivory studs, cyan fissures | Weaver-family paired floating forms; separately sized mirror templates and surface-seated fracture paths |

These are cast-only foci in Iron Arena; the actual equip/ability behavior is defined by the existing combat/registry/ability integration, not these visual assets.

## Iteration and retained evidence

1. All five separate ImageGen concept sheets were generated before any 3D authoring. Original high-resolution PNGs retained with the project artwork; the runtime concept gallery uses compressed original sheets.
2. The first neutral studio pass identified low depth, neck separation, boxy Codex pages and placeholder handles. Subsequent passes rebuilt actual curved solids, source-like grip profiles, metal fittings, front/back orb bands, bowed page stacks and honest paired hover mounts.
3. The selective PBR atlas pass introduced actual original material patches and the exact separately rectified source incantation page art on the curved Codex surfaces. The back is independent dark stone with relief and a real page stack. Artist-source render lighting is only partially normalized; roughness, metallic and normal details are approximated from the artwork rather than measured physical-material data.
4. R3a normalized neutral and rear/underside captures are in the separate artwork review folder. An independent reviewer scored the material/depth/silhouette/motif visually and found no flat-card artifacts or arbitrary rear protrusions. The numerical silhouette proxy is coarse and threshold-dependent: it is not evidence of photographic 1:1 equivalence.
5. R3b/R3c corrected enlarged Null imagery: detached ornamental rune meshes removed, source hooked dark/ivory prongs traced as closed 3D beveled relief, exact local glyph/filigree projection, compact source-sized prismatic crystal with matching spindle spacing. Existing support-hand clearance preserved.
6. R4d refined Glass Choir and Cinder Orrery front/side source resemblance. Glass uses traced independent inner/outer contours with real faceted 3D section, original masked frost/crystal and bronze ornament patches on actual separately sculpted surfaces, physical cabochon and narrower collar. Cinder uses smooth contained amber globe with source-informed magma color/mineral detail and bounded emission, corrected orbital-band UV crossover, true curved cylindrical chalice with four arched openings. Both are source-shaped, not billboard/image-card artifacts. Independent reviewer judged Glass silhouette/motif 5/5 and material/depth 4/5. Cinder curved shell vs crossed plates independently validated.

## Lazy runtime and fallback

- Arcana geometry is authored deterministically in `dist/arsenal-arcana.js` and baked offline into version-tagged per-focus gzip binary geometry packets, including exact Float32 positions, normals, colors and UVs, typed indices, transforms, named groups, bounds and motion metadata. `primeArcana()` is asynchronous, deduplicated per ID and lazy on selection; baseline game startup does not fetch these materials or packets.
- Packet identity, array dimensions, finite values, valid indices, source revision, bounding boxes/spheres, compressed and expanded size limits are validated. A bounded stream and request timeout prevent a hung/oversized asset from pinning the selector indefinitely.
- Browser without the decoder or with missing/corrupt packet retains the tested deterministic authoring fallback; missing source textures retain small intentional colored material/glyph placeholders, not a blank scene. No external CDN or added rendering pass is required.
- Exact packet-vs-source parity is tested independently for every node, transform, attribute, index and mesh-bound value. Corrupt/truncated/invalid-bound packet tests are retained.
- R3a WebGL2 test deliberately returned missing responses for all five geometry packets and all six texture requests. Every prop still rendered all six view angles at its exact geometry count. A separate simulated WebGL context-loss/restore rerender of Codex and Thunder (all atlas maps involved) had exact PNG pixel parity before/after restoration. The latter is isolated material reupload validation, not a full game/device suspend test.
- R4d actual minimal browser primer verified: startup requested zero Arcana assets; concurrent duplicate selections deduplicated. Delayed packet stopped at 15.008 seconds; oversized advertised packet rejected before reading; malformed header and 404 gracefully fell back; success path hydrated exact Sable packet. With one missing source albedo and five good other maps, all geometry/material placeholders remained present and Cinder + Codex actual WebGL context-loss/restore PNGs matched bytes.
- True current roster-tier mounted and roll reports use explicit `standard` and `ultra` loader strings and assert 65,552 versus 131,104 actual Praetor triangles. R3c and R4d each sampled 55 mounted states per tier and 75 rolling states per tier across the five foci; zero body/prop candidate flags. Prior V4/R3a/R3b reports bearing Standard/Ultra labels actually loaded the deprecated coarse hero in both paths, due a shared fixture argument bug. They are retained historical/coarse evidence only; the corrected `*-true-*` reports supersede those labels. Exact mesh parity and neutral render results were unaffected by the loader bug. Sampled spatial probes are not a proof of continuous collision-free motion.

## Reproduction

From the game source checkout:

- `python art-tools/arsenal-arcana/bake-surfaces.py PATH_TO_ORIGINAL_ART` (falls back to in-repository original concept art when high-resolution PNGs are absent).
- `node art-tools/arsenal-arcana/bake-geometry.mjs`
- `node audit-arsenal-arcana-bake.mjs` (exact packet readback and malformed input rejection)
- `CHROMIUM=... node audit-arsenal-arcana-render.mjs OUTPUT` (actual Three.js WebGL2 neutral, front, side, rear and underside). Optional `IRON_ARCANA_FAIL_TEXTURES=1` forces missing packets and maps; `IRON_ARCANA_RESTORE=1` runs context restoration.
- `IRON_ARSENAL_IDS=glass-choir,cinder-orrery,null-canticle,sable-codex,thunder-reliquary node audit-arsenal-mounted.mjs standard` and `ultra`, then `audit-arsenal-roll.mjs` similarly.
- Browser gallery/actual-game audit scripts use software Chromium/WebGL2 at iPhone-width dimensions; these are not measurements of a physical iPhone, thermal behavior, GPU FPS or battery performance.
- Editable art exchange: `node art-tools/arsenal-arcana/export-scene.mjs SCENE_JSON`, `python art-tools/arsenal-arcana/export-glb.py SCENE_JSON dist/arsenal-textures/arcana OUTPUT_DIR`, `blender -b --threads 2 --python art-tools/arsenal-arcana/export-blender.py -- OUTPUT_DIR`, `python art-tools/arsenal-arcana/audit-editable.py SCENE_JSON OUTPUT_DIR REPORT.json`. Standalone GLB maps are embedded portable PNGs; Blender authoring file packs resources and preserves separate visual mesh and named nodes. The editable archive is independent from, not fetched by, the mobile game runtime.

## Method references

- Three.js r180 official geometry, standard/physical material and Texture documentation: https://threejs.org/docs/
- Three.js optimization guide (batching geometry and avoiding many small draw calls): https://threejs.org/manual/en/optimize-lots-of-objects.html
- Khronos glTF 2.0 specification and PBR material semantics: https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html
- MDN DecompressionStream web platform API: https://developer.mozilla.org/en-US/docs/Web/API/DecompressionStream
- Khronos WebGL context loss extension: https://registry.khronos.org/webgl/extensions/WEBGL_lose_context/
- Blender glTF import/export manual: https://docs.blender.org/manual/en/latest/addons/import_export/scene_gltf2.html

The exact concept-derived art, source geometry, source-aware materials and measurable inspection evidence are the objective, not a claim of indistinguishable pixels or unsupported native graphics features.
