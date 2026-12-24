# The Eighth Century Marshal — character lab

**Final preview candidate V4, 2026-12-24 UTC.** Original art-to-3D interpretation of the approved 800-year-old ghoul knight, war general, historian and magic adept. The current game and version 0.0.2 are unchanged.

## Results
- Four component/assembly review rounds, five individual head revisions, independent visual audit. 364 authored mesh objects before material batching; final GLB 300,690 triangles, 105 primitives, 103 mesh definitions, 32 PBR materials, 45 embedded image textures, 15 named articulation bones. All normals and texture references passed.
- Genuine full-dimensional skin, eyes, hair/beard, closed curved layered armor, forge-marked heraldry, scarf, map pouch, chained grimoire, and wrap cape. The V4 cape material switch matches the concept's rear charcoal/oxblood orientation, binary geometry and image buffer views unchanged from V3.
- Exact final GLB SHA-256 `c04369b88e86c0f3533c536c7833b38fac4f935e488f2597f5df5775071c37bb`, 33,408,596 bytes. Editable packed .blend preserved separately. Reconstruct the exact version from tracked parts using `python art-tools/marshal/reconstruct-model.py` then `python art-tools/marshal/integration/split-glb-for-host.py art-tools/marshal/marshal-final.glb art-tools/marshal/preview/assets`.
- Actual Three.js r180 native WebKit 390×844 (software Mesa): 45/45 images hydrated, 22 sRGB and 42 linear texture usages, zero incorrect color-space usages, 113 draws, GL0 in all seven camera views. Portrait and landscape layout probes passed; rotate, touch/pinch, zoom, reset, compare, studio/moonlight verified. No physical iPhone test or FPS claim.
- Nine isolated rigid bone articulation checks at 15° each changed only the expected descendant meshes, max restore error 0m. **Not** game motion, weapon grip or cape/cloth collision validation.

## Audit verdict
**Pass genuine interactive 3D preview, partial match to the art; fail literal 1:1 fidelity.** The approved concept is richer in realistic face/hair anatomy, complex sculptural overlap of steel, intricate bronze engraving, cloth ageing and creases. The next leap is closer sculpt/reference texture fidelity and cloth secondary motion, not triangle inflation. The current hero and live game remain unchanged; do not integrate the replacement until approved and independently retargeted.

- [Authoring source, assets, reconstruction and QA](../art-tools/marshal/README.md)
- [Side-by-side native render evidence](../art-tools/marshal/visual-audit-board.jpg)
- [Independent visual audit](../art-tools/marshal/INDEPENDENT-VISUAL-AUDIT.md)
- [Three.js exact-preview QA](../art-tools/marshal/integration/PREVIEW-QA.md)

## Sources and methods
Blender 4.3.2 editable geometry and glTF 2.0 PBR export: https://docs.blender.org/manual/en/4.3/addons/import_export/scene_gltf2.html ; Three.js r180 pinned local vendor, source https://github.com/mrdoob/three.js . The CUDA-only TRELLIS routes were evaluated; upstream currently lists an NVIDIA ≥16 GB requirement for TRELLIS and ≥24 GB for TRELLIS.2 (https://github.com/microsoft/TRELLIS and https://github.com/microsoft/TRELLIS.2). No compatible GPU was available; the preview is custom Blender authoring, not an AI image-to-3D inference. Original generated concept and maps are included; HDR/floor CC0 provenance is included with the preview. No downloaded protected character assets.

Private review build delivered to the owner separately; public gameplay unaffected.
