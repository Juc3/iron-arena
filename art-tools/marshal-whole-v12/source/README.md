# V12 full model viewer QA
Desktop WebKitGTK / software WebGL, a 390×844 phone-width window, not physical iPhone/Safari.
All test-only hooks appended by dedicated localhost server, not deployed source.

## V8 fixture
`native-v8/finished.json` succeeded on exact previous approved V8 GLB,
31,423,692 bytes, four reassembled chunks and SHA-256 verification,
389,136 total triangles and 304,456 visible triangles, 288 visible skinned
primitives (duplicate Body_Inspection hidden), 53 joints. Five camera
views/portrait zoom, controls ≥44×44 CSS px and no horizontal overflow.
Actual WebGL context loss induced with real WEBGL_lose_context and correct
actual fallback. Light mode DPR1/no MSAA, zero prior errors. Actual canvas
images in native-v8; this fixture does not expose the old face to user.

## V12 exact candidate
`v12-stage.json` records the 64,307,132-byte source split into 8 regular
binary parts; exact assembled SHA-256
63a8cc16e57af126198fa8e22eb64a0fc7722b35f5550b68b0c4c17541793b64,
542,532 total triangles, 53 canonical joints. High-mode software WebKit
test under qa/native-v12. Browser-side capture evidence only; no combat pose/neck
stress or physical mobile performance claims.

### Actual high quality V12
`native-v12/finished.json` passed whole-byte SHA and all eight chunk hashes,
exact 53 joints and 542,532 total triangles. Actual visible neutral character
has 487,000 triangles and 353 visible primitives (plus 64-triangle viewer
floor = 354 render calls). Native WebKit high mode 390×844, 4 MSAA samples,
actual hero/front/profile/rear/portrait and portrait zoom; real
WEBGL_lose_context triggered original exact static render. No WebGL errors.
Actual portrait shows remaining collar-edge/neck visual seam and stylized
hair-card quality in close-up; no claim of 1:1 art/physical phone performance.

### Actual reversible sliders
`native-slider/finished.json` passed exact V12 Light 3D native WebKit test.
17 groups / 116 authored armor nodes / 258 affected skinned primitives.
Left shoulder 115% max bind-local vertex change 0.02375535m; 2,326 rendered
pixels change relative to baseline; every other group remains original.
Body 85% and 115% transform all geometry+rig uniformly around the original
ground pivot, anchor error <1e-8m. Reset Piece preserves body value, Reset All
restores all original geometry references and the exact original rendered
canvas (pixel-for-pixel identical). Five actual editor controls ≥44px tall
and wide, no horizontal clip or WebGL errors. These are neutral reversible
transforms, not clipping-certified gameplay customization.

### Final maximum-size fit and altered-state fallback
`native-fit/finished.json` confirms final 1.12× height margin at 115% body
fits entire visible character in actual hero canvas, both boots and head
inside frame (see body-115-fitted.png). Real WebGL context loss while the
115% edit is active displays exact original neutral poster; controls disable
and explicit message states "Static render shows original 100% sizing.
Retry live 3D to customize." No prior GL error. Final app.js SHA
ecdbf3f6187d3ecae93e5c8bd8f70e1cbeac0e41e6ab68a3d7f7bbe9e667c4f8.
