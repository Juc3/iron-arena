# Marshal body candidate B2 — scan-derived anatomy comparator

**Review candidate only.** A continuous male scan surface with custom 53-bone rig, no armor, no game changes. The opaque charcoal review material is a vertex-color surface on the body, not a separately fitted sewn garment. Face is generic and younger than the approved older Marshal art; hair, actual skin textures, wrinkles, garment and armor are not complete. Do not treat this as a 1:1 character.

## Provenance
- Blender Studio Human Base Meshes bundle v1.4.1, CC0; scan-derived realistic male credited to Dan Ulrich. Official archive: https://download.blender.org/demo/asset-bundles/human-base-meshes/human-base-meshes-bundle-v1.4.1.zip ; catalogue and license context: https://www.blender.org/download/demo-files/ and https://developer.blender.org/docs/release_notes/4.0/asset_bundles/
- Prior verified archive SHA256 811f43accbb31a88266d932f8f5563b2d13586fca0ba2693aad1f5fe582b3515 (50,643,039 bytes). Extracted working source official-human-base.blend SHA256 3c121505651140ceb4d69fd1d8923f7788ffadd81672f5be14845a5f2c75c137.
- Native scan body GEO-body_male_realistic and native separate eye meshes. Level-one multires evaluated; mild proportion/cheek/brow/pectoral changes. No third-party proprietary models or texture maps used.
- Manually fitted joint landmarks to the actual scan rest pose (not proximity-transferred). Blender heat-skinning on level-one body; top four normalized. Canonical 53 bone names; root floor to z=1.85m.

## Exact final files
- studio-body-v2.glb SHA256 e46a68070a72befe4ab9469f9ad5f3f3c559a0a30657f7b3a23b8ebd34104087
- studio-body-v2.blend SHA256 2d797e470e7e7ea2ad67c4a0ed4b39bf156a20880a1f6ca5029563715e8fc5fa
- build_studio.py and revise_studio.py retain generation and correction steps; studio-report-v2.json and glb-gate-v2.json retain actual measurements.
- v2-front.png, v2-side.png, v2-back.png, v2-threequarter.png, v2-portrait.png are actual Blender renders of this revision.
- Earlier V1 rejected due eye transform artifact below floor and ragged clothing boundary. V2 eye geometry baked to correct world coordinates with head-bound weights. V2 silhouette is visually revised, anatomical and continuous, but not yet the commanding aged finalized art direction.

## Verified structural / pose tests and limits
Body 42,342 vertices, 84,680 triangles; no missing heat weights or repairs. 1,884 vertices originally had >4 influences; maximum discarded raw fraction 12.13%. Exported GLB has 3 meshes, 3 skinned nodes, 3 skinned primitives, one shared skin, 67,454 UV-split vertices. All tested influences finite, joint indices valid, no unweighted vertices, max weight-sum error 1.4e-7. Native eye bounds z1.719–1.745m, x ±.022–.048m.
At stride / guard / crouch evaluated Blender LBS surface all vertices finite; 95th percentile edge ratio ≤1.004; local extrema reach 1.912 stretch and .187 compression at deep crouch. This metric is not proof of collision-free skin. Independent surface-pair test and full move-cycle review remain required; toes/lips and limb contact produce some overlapping triangles even in bind. Do not claim collision-safe movement or gameplay ready. This candidate is a body anatomy comparator and a genuine independent rigging experiment.
