# Marshal V11 facial groom — review V6

This is a separate original groom study on the exact V10 B3 head and its canonical 53-joint rig. No original source/face/eyes/skin or playable game changed. Runtime and editable native authoring both exist; **not cleared for unrestricted combat**.

## Selected visual candidate

`facial-tufts-v6.blend` preserves the exact V10 head, scalp and skin for comparison and replaces only original brows, moustache and jaw fibers. New source modules:
- `Character_Beard_V11_ArticulatedTufts`: 231 curved, cambered guide-shaped cards, 5,544 tris.
- `Character_Beard_V11_MoustacheTufts`: 166 cards, 3,984 tris.
- `Character_Hair_V11_BrowTufts`: 112 cards, 2,688 tris.

Total 509 original groom cards/12,216 triangles, 3 primitives/one shared atlas material, 53 existing joints. Each card has independent irregular tapered curves, varied lengths and a bowed cross-section; density feathers towards philtrum, cheek, brow and chin boundary. Original deterministic 16-tile `beard-atlas-v6.png` contains hair shapes with uneven start/end, charcoal roots and muted silver tips. `beard-normal-v6.png` is an explicitly flat tangent-space normal texture (not a claimed fiber-baked detail texture). UVs and explicit tangents define direction; actual exported `KHR_materials_anisotropy` strength .38, roughness .78, nonmetallic and specular factor .28, alpha MASK threshold .30, double-sided. Normal map is a fallback basis; shader response is a test in pinned Three.js, not physical hair BRDF.

Exact V6 isolated GLB: `facial-tufts-v6.glb` (1,448,988 bytes), SHA256 `9a4148410cd011078f40a16074cc3d1b5cd414048920afcac90bccd6f18ea553`. Source compressed `.blend` SHA256 `ec5f879c3eb7048e420747b177261f9b3d7e1dc204d4dec0e8374e46371cd05f`. All exported mesh attributes POSITION, NORMAL, TEXCOORD_0, TANGENT, JOINTS_0, WEIGHTS_0 were directly inspected. No render assets copied from others.

Actual Blender Cycles portraits `facial-tufts-v6-front.png`, `facial-tufts-v6-hero.png`, `facial-tufts-v6-profile.png` use the V10 camera/light framing and compare facial hair over old scalp groom; no new scalp claim. In V1, overly bright separated ends appeared like teeth; V4 muted the color and root gradient and improved skin transfer but under-read as stubble; V6 widened coherent silver midtone coverage and longer center taper. Renders are intentionally raw low-sample previews, not final beauty photographs.

## Editable physical hair authoring

`native-facial-v6-anchored.blend` SHA256 `57083bcafc5f57d19dc75498bc7a3474d751fba75d7a35b9c7b0af23e8206d70`, three true Blender CURVES objects derived from V6 card guides, 9,436 hairs (5,544 beard / 2,324 moustache / 1,568 brow). Each native curve has editable positions and physically tapered radius, dark-grey/silver root-to-tip Principled Hair BSDF palette, independent material groups, and exact `surface_uv_coordinate` on original head UVMap; roots anchored to nearest triangle within 35.09 µm. Card source objects hidden. Native Curves source is bind/static groom editable for look development; no claim of evaluated native curve skin/physics export.

## Independent raw geometric audit

`facial-tufts-v6-audit.json` records neutral, +/-28° yaw (neck X -10°), pitch-up head -20°/neck -8°, deep pitch-down head +18°/neck +12°. V6 neutral, yaw both, up: zero raw card vertices >2mm below skin, zero eye pairs, zero collar pairs across eight imported approved V8 armor/mantle objects. All tested eyes zero. Deep down: 1,578/4,851 chin card vertices >2mm beneath nearest skin, 111 front gorget polygon pairs. These unmasked raw geometry counts are conservative and not hidden by alpha. Head itself intersects approved front gorget during this same extreme pose (303 raw face pairs from `collision-head-v5.log`), so hair-only exact-root fixes cannot clear all contacts without posture/collar adaptation. V5 experimental explicitly set morph `BeardChinDownCorrective`, value 1 at +18/+12° down, .5 at +9/+6°, 0 for others, corrected >2mm raw skin from V4 1,048 to 1, but collar still 95 raw pairs vs original 93. **V5 not selected** and no automatic pose driver is installed. Preserve face; full pose/armor clearance blocked until integrated rig test or validated posture constraints.

## Reproduce

Run from this folder's parent using Python/Pillow and Blender 4.3.2, no external downloaded add-on:

```sh
python marshal-body-v11-beard/atlas_v6.py
blender -b -t 2 -P marshal-body-v11-beard/build_v6.py
blender -b -t 2 -P marshal-body-v11-beard/render_v6.py
blender -b -t 2 marshal-body-v11-beard/facial-tufts-v6.blend -P marshal-body-v11-beard/audit.py -- facial-tufts-v6 V10_HeadB_ElderDonor
blender -b -t 2 -P marshal-body-v11-beard/native_v6.py
blender -b -t 2 -P marshal-body-v11-beard/attach_v6.py
```

Source B3 file expected under `marshal-body-v10-release/head-b3-v8-combined.blend`. V6 native anchoring adapted from the team's native scalp anchor workflow with exact head mesh UV and triangle barycentric nearest point. The runtime mesh and native master are retained independently. No physical iPhone or full running/combat test; separate Three.js reviewer handles actual browser material/candidate assembly. No publishing or live file replacements run here.

### Additional isolated raw pitch sweep

`facial-tufts-v6-pitch-audit.json` and `audit-pitch-v6.log` add head+neck proportional down tests. At total 7.5°, 15°, 18° (head 60%, neck 40%) all raw facial card >2mm skin, eye/collar, and original head-collar intersections zero. At 20.1°: beard gorget 14, original head gorget 93; at 22.5°: 88, 140; at 25.5°: 87, 235; at 30°: 111,303. A conservative 15° total combined pitch is tested clean in these exact fixture conditions, but full gameplay and simultaneous yaw/pose combinations are not certified; no runtime pose clamp implemented. This establishes that the limiting contact is underlying head/collar fit, not simply hair shape.

## Runtime alpha repair V9 (same geometry)

Browser WebKit showed V6 facial cutouts nearly vanished at normal view size, even though native Cycles rendered them. Original GLB embedded alpha-zero RGB median [0,0,0]; cutoff .30 combined with mip alpha attenuation yielded only 10.5%,6.1%,4.7% covered texels at 64x64/32x32/16x16 box mip. V7 lower .135 cutoff alone did not fix the color issue. V8 1px opacity expansion at .20 still retained dark hidden RGB. V9 `coverage_v9.py` performs tile-local nearest valid pigment extension into hidden RGB (zero-alpha pixels do not become opaque from this color repair), 1px alpha spread from max neighbor at .85, restrained root→tip lift (max16%), MASK threshold .10. Exact exported `facial-tufts-v9.glb` retains embedded alpha-zero RGB median [128,123,113], whole texture RGB mean [130,125,115]; measured box mips 43.5%/50.4%/55.5%. SHA256 `87aba7244aefcc1cfb927bbbef0e4774028d8411f388df86385e4cc46c504022`. V9 keeps all V6 geometry/rig/attributes byte-identical, so raw geometry collision constraints unchanged; alpha-covered collision counts must rerun because alpha mask changed. Runtime visual pass required against exact combined V9 and scalp candidate. No publication performed.
