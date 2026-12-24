# Three.js r180 character review: evidence log

The application is an isolated visual inspection, no existing Iron Arena game or deployed build changed. It loads real Three.js GLTFLoader geometry and embedded authored PBR maps. Local vendor source from the existing pinned r180 distribution; local CC0 HDRI and floor atlas provenance included. All assets are local static files; no external requests.

## Iterative audit
- Fixture only (retired Praetor GLB in a separate deleted QA copy): verified browser UI event paths, never used in the final preview.
- V1: actual native Linux WebKit 390×844 (software Mesa) loaded GLTF split, 322,492 triangles / 90 meshes / 26 materials / 34 textures, GL0; all seven cameras and controls passed. Reviewer requested a more grounded studio. Added rendered gradient backdrop, stone albedo/normal, depth fog, softer shadows and capped render DPR; verified those in actual V1 rerender.
- V2: revised actual GLTF, 300,690 triangles / 105 meshes / 32 materials / 45 images hydrated; 22 sRGB base map slots and 42 correct non-color input slots; zero color errors, HDR and floor maps ready, GL0. Full control audit passes. Reviewer requested less blue/warmer key. Changed lighting to warm-neutral key/fill and reduced blue reflection; actual V3 capture confirmed warmer tones.
- V3 native 390×844: same 300,690 / 105 / 32 / 45, all texture checks and HDR/floor ready; 113 actual renderer draws, GL0. Seven view presets, pointer orbit dispatch, pinch dispatch, zoom in/reset, compare and concept tabs, moonlight passed. WebKit 844×390 and 320×568 layout-only probes: 15 controls visible in flow, all >=44 CSS px tall, no horizontal overflow; natural vertical scroll. No physical iPhone or refresh rate measurement.
- Scene captures are production canvas output. QA harness adds only a capture hook immediately after real draw/error check; pointer events synthetic through production handlers with pointer capture stubbed for untrusted events. Test state does not ship.

## Runtime behavior and limits
Uses static, on-demand rendering unless optional rotation is active. No animation/hit authority in model viewer. Orthographic 35.264° isometric angle reproduces the game's pitch; close framing means preview is not exact game camera footprint. All camera views preserve rest-pose geometry (no untested articulated combat poses). The model is an original concept interpretation with visible visual gaps from direct 1:1 parity. Physical device loading and FPS remain unverified.

## Host packing
The original canonical embedded GLB remains untouched. Exact lossless split verifies every raw bufferView and emits <=20MiB external buffers to comply with per-file host limits. All GLTF indices, texture bytes, accessors, mesh data and material indices are preserved. The preview runtime contains only actual final model, source concept, viewer, local sources and vendor assets.

## Final V4 exact release-candidate review
Canonical SHA-256 `c04369b88e86c0f3533c536c7833b38fac4f935e488f2597f5df5775071c37bb`; V4 only two cape mesh material assignment arrays changed. All binary model/texture ranges unchanged; split 442 exact views into 20,967,028 and 12,311,116 byte buffers; only `assets/marshal.gltf` differs from V3 runtime. Final archive verified against all 19 file hashes. Actual final native WebKit 390×844 renders pass seven camera presets plus compare and moonlight, all controls, pointer orbit/pinch dispatch, zoom/reset, textures hydrated with correct color spaces, no WebGL errors. Rear view now matches source charcoal on viewer-left and oxblood on viewer-right. Independent visual review remains qualitative: original concept interpretation has lower ornament and sculptural detail than artwork; do not describe as exact 1:1 or as integrated/animated gameplay.
