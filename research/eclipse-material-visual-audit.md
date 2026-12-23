# Eclipse Crucible: actual runtime material audit
Audit date: 2026-12-23 UTC. User's report: arena looked like five-polygon playdough and effects reference was not visible.

## Root causes
- Previous floor and architecture used generated low-detail maps, not matched photo-derived PBR surfaces. Repeated normalized box UVs stretched masonry on differently scaled instances.
- Original actual WebKit startup showed flat 2×2 placeholders; floor maps were deferred behind armor until safe idle simulation. Worse, replacing image dimensions on an already GPU-allocated 2×2 Three.js texture produced GL1281, with original pixels persisting even when map counter claimed 4/4. Actual independent checker probe reproduced this. Three.js explicitly restricts dimensions after initial use: https://threejs.org/docs/pages/Texture.html .
- Replacing image-bearing Texture objects instead of resizing them, rebinding all material/clone slots, disposing old allocations once, and bounding pre-visible texture warmup fixes root cause. Degraded texture decode failures are counted, not silently hidden or allowed to block forever.
- Original procedural night pool had several high-frequency intersecting sinusoids, making a false checker glare over the floor. Removed grid; local reflection-shaped lighting remains a stylized approximation, not ray tracing or physically simulated mirror images.
- Asset/model audits had passed topology/triangle gates but did not guarantee actual appearance. Real WebKit frames exposed these issues. New exact source audits require visual evidence as well as functional metrics.

## Sources, maps and processing
Real 1K CC0 photo assets from Poly Haven: [license](https://polyhaven.com/license).
- [Stone Brick Wall 001](https://polyhaven.com/a/stone_brick_wall_001) (2.5 m), Dimitrios Savva (Photography), Rico Cilliers (Processing).
- [Rock Boulder Dry](https://polyhaven.com/a/rock_boulder_dry) (1.8 m), Savva/Cilliers.
- [Rusty Metal 04](https://polyhaven.com/a/rusty_metal_04) (2 m), Amal Kumar.
- [Large Floor Tiles 02](https://polyhaven.com/a/large_floor_tiles_02) (3 m), Rob Tuytel.

`dist/lighting/ECLIPSE-PHOTO-SOURCES.json` records exact source URLs, MD5 verified against Poly Haven API, author, dimensions, processing and each delivered asset SHA256. Color maps graded; normal data preserved in 8-bit RGB lossless WebP except the author's floor remap; unmodified architecture ARM JPEG channels preserved (AO red, roughness green, metallic blue). Floor's original scanned square courses remapped into irregular rectangular staggered courses with identical color/normal/ARM transform, strengthened matched mortar recess and local wetness variation. No copied light blobs from source concept or effects reference. 12 maps are 1024×1024, encoded 9,150,398 bytes, conservative decoded RGBA8+mips 64 MiB (plus original auxiliary iron and other game textures). No claims of mobile GPU compressed residency.

Metric UV projection uses physically sized instance bases for planar architecture. Curved hardware falls back to original unwrap; first mixed-normal projection distorted 22.8% bronze surface and was rejected. Final wall/cutstone extreme area distortion 0%; curved hardware <6%. Merged sentinel baked UVs initially distorted 37% steel, 36% bronze; per-triangle single dominant physical projection fixes severe mismatch to zero, preserving geometry, normals and triangle count. This may show texture-axis transitions under close inspection; the isotropic oxidation scan and diffuse/roughness intent reduce impact, not claim perfect unwrap.

## Visual iterations, measured actual WebKit (landscape)
- Previous shipped runtime: flat blue-grey floor, checker glow, no visible real scan despite download.
- v2: genuine floor photo-textured first visible frame, eventual all maps/armor/HDR/post active, but icy pale square grid, nearly invisible medallion.
- v3: staggered dark slate, less uniform faux glare. Exact 144 paired projected sunwheel ray/side samples from actual WebKit: median sRGB luma .309 vs slate .283; +.025 median contrast, only 32.6% exceed +.035 (rejected by visual auditor).
- v31: decoupled dark scan from inlay; ray .639 vs slate .288, +.348 contrast, 99.3% exceed +.035. Too bright/painted graphic, rejected. Dedicated silver guardian base similarly appeared white toy armor. Guardian shape/neck placement and ambient flame passed visual inspection.
- v32: intermediate patina uses scan's linear luminance remapped to an aged mineral or muted alloy over original vertex/material color. No extra textures, draw or sample vs v3; photo roughness and normals preserved. Intended to recover visible aged material rather than pure white graphic. Independent settled actual WebKit landscape passed: ray .4647 vs adjacent slate .2869; median paired contrast +.17306 (target +.15–.20), p05/p95 +.1309/+ .2177; 99.3% exceed +.035. Weathered, readable, grounded muted-gray guardian and bronze edging were independently accepted; measured night HDR, all 9 architecture/3 floor/6 armor maps, and post active. No assertion of exact photographic 1:1 concept match.

## Tests
`audit-eclipse-photo-materials.mjs`: real 12-file size/hash/png-or-WebP dimensions; 13 texture identity replacements across 51 slots including cloned apron (disposal once); wrong-size reject no deadlock; measured planar/hardware/sentinel UV area; inlay/material patina through real art-style/Cel shader hook custom keys. These are source/CPU audits, distinct from independent actual WebKit screenshots and GL tests.

Original cutaway preserved: alternate cutaway rejected after actual rendered coliseum vanished at gameplay gate. No changes to player/attack physics or controls caused by arena materials. Prototype visual target differs from gameplay camera; no hardware iPhone thermal/FPS, 120Hz, or photoreal match claims. 

Final independent high-DPR portrait (logical 390×844; physical framebuffer 780×1688, DPR 2) WebKit on software GPU passed the same v32 scene/materials: 26/26 sampled GPU maps varied, zero GL errors, zero shader errors, all architecture/floor/armor textures and measured night HDR/post active. Portrait and landscape visual gates both passed as qualified improvements. Subsequent exact final runtime only overlays separately proven orientation watchdog, five comic-panel normal-buffer fixes, and three independently approved VFX files; the arena scene source remains byte-identical to tested v32. Physical iPhone thermal/FPS and human subjective acceptance remain open.
