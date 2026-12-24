# Marshal body V6 separate preview

Deliver **runtime/** only. This is a diagnostic viewer, not production game code. The two candidate GLBs are staged copies, so freeze their exact final bytes before release. For each candidate, record its source and SHA-256. The UI keeps garment meshes visible in all views and does not expose a garment removal or object visibility control.

The viewer uses pinned Three r180, GLTFLoader, HDRI lighting, and real SkinnedMesh objects, with model-specific world coordinate skeletal direction targets for moderate diagnostic poses. Both body candidates are normalized to 1.85 m display stature; native source dimensions stay in diagnostics. This comparison does not certify collision-free skin or armor movement and does not show combat animation.

## Native local QA

Use an unused X display and local port. The QA tool injects extra code into the response during local tests; none of that code is shipped.

```
cd <local-viewer-checkout>
sha256sum runtime/assets/candidate-*.glb
./qa-tools/run-native.sh "$PWD/runtime" "$PWD/qa-frozen-portrait" 197 8627 390 844 'index.html'
./qa-tools/run-native.sh "$PWD/runtime" "$PWD/qa-frozen-landscape" 199 8629 844 390 'index.html'
```

The output `finished.json` contains `success` or the error and state. PNG captures show actual WebGL pixels. Automated checks cover both candidates, six camera presets, five poses, true mesh deformation, neutral reset, ground alignment, complete named rig, synthetic pointer orbit & pinch, zoom, reference comparison, moonlight, no reported GL errors and viewport controls. Visually inspect screenshots independently; statistical tests cannot certify anatomy, silhouette, deformation aesthetic or absence of intersecting skin. This is native local WebKit software GPU, not a physical iPhone test or performance claim.

## Frozen candidate identity

- A3 `marshal-body-v6-mpfb/marshal-body-v6.glb`: `48a1347b408042d091c9c12c62d881e355887a5c282f9706eb06da6dfbd835f8`.
- B2 `marshal-body-v6-studio/studio-body-v2.glb`: `e46a68070a72befe4ab9469f9ad5f3f3c559a0a30657f7b3a23b8ebd34104087`.

Earlier A1/B1 and A2/B2 capture directories are provisional, not release evidence.

### Exact frozen QA results (A3/B2)

Both portrait 390×844 and landscape 844×390 pass actual native local WebKit checks; minimum measured button width and height 44 CSS px, scroll width equals viewport width. Both models have 53 named bones and no missing diagnostic bones. A3 reports 28,796 triangles, B2 86,856. Each of the four non-neutral authored diagnostic targets visibly changes skinned vertex positions; max sampled displacement 0.263–0.448 m for A3, 0.412–0.587 m for B2. Neutral displacement returns exactly zero. Ground alignment residual below 3.1e-9 m. No reported WebGL errors. A3's source garment renders dark enough to obscure some body contour, so this appearance remains a visual quality concern independent of these structural passes. B2's corrected eyes now appear attached in actual browser screenshots. No collision-free deformation, physical iPhone validation or production approval is claimed.

### Additional exact A3/B2 lighting verification

Added optional **Form light** using shared neutral frontal key/fill, hemispheric intensity, and exposure only. The GLBs are unchanged. Studio remains the default because the stronger form lights improve very dark A3 silhouette definition at the expense of pale skin highlights, especially B2. The focused native 390×844 test passed all three lighting states (Studio, Form, Moon) and reset for both candidates, no GL errors or clipped controls, with actual `qa-light-portrait/{a,b}-{studio,form,moon}.png` captures. This is not a material adjustment to conceal the source garment issue.
