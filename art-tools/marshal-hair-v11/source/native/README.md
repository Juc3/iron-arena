# Marshal V11 guide curve hair authoring study

Editable native Blender 4.3 Hair Curves master, not a browser-ready asset. B3 V10 head/eyes/skin and canonical rig remain frozen. Native scalp and facial geometry separate from independently exported runtime card system.

## Production
- V1 made 82 center paths and 18,940 child curves. **Rejected** after real render: visible arch holes at crown, excess lift, clumped tube-like shapes. Root gap before attachment up to 8.62 mm.
- V2 increased underlayer paths 40→81, total guides 123. Crown loft 21–42 mm→8–15 mm, narrower waves with overlapping scalp-conforming sweep. 20,220 native Hair Curves and four physically based hair shader color ramps. Nearest scalp triangle root snap and UV binding. Hero confirms daylight holes gone; silhouette somewhat slick/short.
- V3 modest supported +3–6 mm crown volume, staggered temple/nape +12–30 mm trailing drop, +6–13 mm rear and subtle outward flare; shared guide-locks-v3.json for independently built mesh derivative. Real Blender render uses neutral comparison camera and lighting. Native shape still differs from concept: cooler color and shallow forelock. Cycles native strands exhibit sampling grain; this Blender binary has no OpenImageDenoise support.
- Combined source imports independent V6 facial native curves (5,544 beard, 2,324 moustache, 1,568 brows) on exact B3 scalp surface/UV. No additional rig. Native master has 123 guide curves, 29,656 physical strands and 506,360 control points; guides hidden in render, editable. Static authoring, runtime skinning separately audited. No gameplay integration.

## Files
- build_native_v2.py, attach_native_v2.py, refine_native_v3.py, assemble_native.py: procedural authored guide workflow and assembly.
- guide-locks-v3.json: world-coordinate center guides and normals, physical widths, layer/zone metadata.
- marshal-native-v11-v3-anchored.blend: scalp native master with V10 facial mesh baseline.
- marshal-native-v11-v3-complete.blend: combined scalp/facial actual native editable master with packed original maps.
- audit-native-v3.json, audit-native-complete.json: re-opened source/rig audit; exact face+eye vertex positions, loop indices, UVs, weights, object world matrices and rig bone rest matrices. All native UV root attachments counted; maximum distance 35.30µm; no inward roots. Not a neck-motion/full armor clipping certification.
- render_native_complete.py: actual native complete hero/front, no painting or image synthesis.

## References
See retained project research research/marshal-hair-production-003.md for Blender native curve, Epic's layered card approach, directional material glTF compatibility and render acceptance criteria. Native Cycles hair BSDF is not equivalent to Three.js material; use runtime export derivative for game-view evaluation.
