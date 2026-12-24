# B3 + V3 skin + V8 groom standalone inspection
This is an actual source-derived 3D head, not a generated flat portrait and not an integrated Iron Arena character. It is a visual candidate awaiting the user's feedback.
- Original donor: Mint CC0 old man head; geometry reshaped only at crown and eyes. Original donor UV coordinates preserved.
- B3: revised eye openings from wide and bright rejected B2, using separate eye forms and muted sclera/amber iris, no mesh/armor/body change. Exact B3 topology audit: two closed aperture loops, no nonmanifold edges or exact zero-area triangles.
- Skin V3: authentic source UV albedo/normal/ORM textures, subdued ashen tone and localized wrinkles, faint blue vein and zero metallic; no reference copied or texture-only fake eyes.
- V8: independent geometric brushed gray fibers, beard/goatee, moustache and brows, separately editable and canonically skin-weighted. V8 is a targeted improvement to V7 beard rooting; scalp groom identical.
- Exact seven mesh combined head file uses 53 joint canonical rig; 356,730 triangles, 3 packed texture images (2048²) and vertex color fiber meshes. Max per-vertex weight sum absolute error 4.2e-7. High-detail studio review, not mobile optimized; no physical mobile validation.
- Exact version: head-b3-v8-combined.glb, SHA256 db423609b051112853cc6da2ba473ac46c51ec08d4e8a46a6a9a05f6e98ac0cf. Source head-b3-v8-combined.blend.
- Front/hero views rendered directly from exact V8 source; previous V7 profile/back are comparator only (same scalp, earlier beard/brow).
- Neutral clearance validated in V7 against actual eye pair and V8 armor collar. Extreme downward pitch still violates beard/neck/collar; no animation or production readiness claim. V8 needs pose follow-up and mobile LOD.
- Source builder at marshal-body-v10-head/assemble_b3.py, base head build_head_b.py, skin sources and groom_v8.py in corresponding workspace directories.
