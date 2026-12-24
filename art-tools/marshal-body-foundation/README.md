# Marshal body foundation — A3 / B2 (body approval, not final character)

Private owner-only comparison viewer: https://iron-arena-marshal-character.freshbunch13.chatgpt.site . Current live game and its version remain unchanged. This stage replaces the failed rigid mannequin workflow, not the game's player.

## Reconstruct exactly
From this directory, run `python reconstruct.py`. The script verifies every checked-in binary part and final SHA256, then assembles runtime GLBs into preview/assets/ and portable packed, editable .blend files into authoring/. Serve preview/ over HTTP. All required viewer resources are included. The portable Blender files were saved compressed with autoexec disabled and public asset paths normalized; their bytes differ from the original Blender authoring files, but geometry/rig/material data is retained. The preview GLBs are byte-identical to the reviewed exports.

A3: 4,054,392 bytes, SHA256 48a1347b408042d091c9c12c62d881e355887a5c282f9706eb06da6dfbd835f8.
B2: 5,360,692 bytes, SHA256 e46a68070a72befe4ab9469f9ad5f3f3c559a0a30657f7b3a23b8ebd34104087.

The private viewer normalizes display stature to 1.85m, uses a common camera/environment, and tests five moderate pose presets. Form light is optional; the actual A3 cloth atlas is very dark and the additional fill can wash pale skin. No source material change or deceptive surface filtering is applied.

## What was built
A: original complete CC0 MPFB aged masculine mesh, fitted eyes, 53 real joints and four normalized influences, body 13,380 welded vertices, 26,756 tris. V1/V2 rejected lower pec bulges and cut-face edges. A3 corrects thorax profile, neckline, material and 40 initial oral-region self pairs. Native 1.90m source. A3 recommended engineering starting body, not the final anatomy preference.

B: CC0 Blender Studio scan-derived masculine base, native multires level 1 evaluated to 42,342 welded vertices and 84,680 tris. 53 canonical bones individually fitted to its true landmarks and heat-weighted. Native 1.85m source. V1 eye transform defect fixed; B2 corrected world-space eyes, continuous clean vertex-color underlayer, mild proportional and age sculpting. Stronger athletic silhouette, still youthful bland face; more pose stress problems than A3.

Both inspection covers are surface coloring on continuous body, NOT separate cloth geometry. No finished armor, hair, beard, shoes or combat-specific animation. Plain covered toes are an anatomy-stage limitation. The approved concept remains the style reference.

## Source and validation
- [A3 source provenance and builder results](mpfb/README.md), [B2 source provenance and builder results](studio/STUDIO-CANDIDATE-NOTES.md).
- [Original production reset research](../../research/character-production-reset-002.md), [probes](../../research/character-production-probes/README.md).
- Full independent exact-export results in audit/; actual preview evidence in audit/body-foundation-actual-comparison.jpg. Source authoring scripts in mpfb/ and studio/. The scripts were authored against public CC0 inputs described in notes and main research; paths to data are relative to a configurable local source directory, not vendor code. The packed .blend files are the authoritative editable source; reconstructing them requires no external download.
- Real local WebKit portrait and landscape: both 53 named bones, 6 views and 5 diagnostic poses; exact neutral reset, actual skinned vertices deform, 44px controls, no WebGL errors; optional Form light independently checked. This is not physical iPhone/120Hz or collision approval.
- Independent surface tests: A3 zero nonadjacent body pairs in bind; alternate relaxed 12, 90° elbow 13, 120° elbow 49, knee90 31, knee115 74, crouch21, stride21. B2 bind245, alternate relaxed +95, elbow90 108/114, knee90 +143, deep knee165, crouch116, stride34. Eye contacts are fitting/cavity contacts, separate from body overlaps. Different triangle densities mean pair count isn't direct severity comparison. Both fail generalized flex certification. Body shape and visual direction must be approved before separate draped undergarment and modular armor; follow up with shoulder/elbow/knee corrective deformation, cloth and rigid plate collision audits at real pose envelope.
