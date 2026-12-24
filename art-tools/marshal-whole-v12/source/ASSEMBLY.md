# Marshal V12 whole character: neutral wardrobe review
Exact preserved character components are assembled in `marshal-complete-v12.blend` and `marshal-complete-v12.glb`. This is a neutral character review, not a playable integration or approval of combat poses. The current game and previous previews are unchanged.

## Assembly
- V9 approved body/clothing/armor, dark bronze trim, separate ceremonial long cloak and historian tome/pouches retained; old rejected V9 eyes, scalp and beard seven nodes removed.
- Approved V11 R8/V9 groom and both eyes copied byte-for-byte into runtime; all head geometry/material/skin attributes above z1.600m verified exact at 1µm tolerance. Donor head neck only cut below z1.590m. Original donor skin material and 2K texture maps copied exact from frozen V11.
- Old B2/V9 body alternatives cut at z1.570m; remaining body position/weights unchanged below cut, 180 unaffected V9 wardrobe/armor/cloth/regalia nodes use exact original GLB resources. Body_Inspection retains anatomy, hidden in default review. Body_ClothedSkin retains visible skin where garments don't cover it. New exact ring bridge is separate, weighted on canonical rig; lower ring from inspection body 136 vertices, upper ring from donor 372, intermediate 506. Adjacent boundary positions/weights copied; no overlapping head or old face.
- Independent diagnostic shows inspection body+neck+head shared spatial seams zero unmatched/non-manifold edges at z1.54–1.62m, max weight variation on coincident seam vertices 1.35e−7. Clothed variant deliberately masks torso skin; lower 136 boundary edges around z1.57 hidden beneath garment/gorget. No full-body exposed-skin material seam certification or combat movement clearance.
- Rig 53 joints and inverse bind matrices exact; selective GLB graft avoids geometry/texture degradation from unnecessary re-export.

## Source/rebuild
`assemble.py` opens exact V9 authoring and imports V11 standalone authoring, clips local head/body neck bands, creates weighted ring bridge, saves full scene and exports only edited meshes. `graft.py` reconstructs exact GLB from original V9 and V11 plus neck edits, verifies original skin order and IBM bytes, compacts unused buffers. `render_one.py` renders actual source one view per process (front/hero 24 samples, side/back 16). `render_assembly.py` initial 24-sample sequential script succeeded front but hit cloud memory limit on next render; single-view process avoids retained buffers. OIDN is unavailable. Actual browser tests separately verify exact GLB and neutral visible model.

## Limits
Neutral static review only. Prior raw pose audit identified chin-down collar/hair clipping, garment compression, cloak/stress constraints. This assembly does not claim those resolved; no combat, mobile thermal or 120Hz performance certification. The original approval-compatible V11 face/groom and V8 armor assets are preserved separately. Whole character is a stylized original interpretation, not a photo-exact claim.

## Exact final review candidate
- Runtime GLB SHA256 `63a8cc16e57af126198fa8e22eb64a0fc7722b35f5550b68b0c4c17541793b64`, 64,307,132 bytes; authoring SHA256 `3bfc996a45834d1915c1e9e262be7b7f8b84aede99419bafc08b8df8c56f4219`.
- 192 mesh nodes, 542,532 triangles including hidden alternate body; default visible 487,000 triangles and 353 primitives. This is a high-detail neutral review, not a physical-phone performance claim.
- Independent exact runtime neutral contact probe reports no head/bridge/collar crossings, no groom collar or eye contacts and no >2mm deep skin hits. Eye/head anatomical aperture raw intersections (154/200) unchanged vs approved V11. Existing stress-pose limits remain.
- Actual neutral source four views: `final-complete-front.png`, `final-complete-hero.png`, `final-complete-profile.png`, `final-complete-back.png`, and combined `marshal-v12-four-angle-review.jpg`.
