## Body anatomy redo — CURRENT BRANCH (supersedes V4 body)

Owner rejected V4's inflated armor. This branch replaces the body with a fitted anatomical base and angular formed plate. [New implementation and audit](BODY-REDO-NOTES.md) · [Same-camera visual evidence](body-redo-comparison.jpg). The old head and regalia remain. The V4 information below is historical, not the current model; `python reconstruct-model.py` now reconstructs the new exact model (SHA-256 `bbcce2b31531c21949c4301734738704ebee48beebc58834e1190f6e4c6d9712`). Follow existing host split instructions to reconstruct the exact 19-file runtime. No V4 cape patch needed on a rebuild; source has final cape orientation already. The model is a body-redesign preview only, not gameplay integration.

# Iron Arena — The Eighth Century Marshal
Editable character-authoring source • preview candidate

The approved direction is an 800-year-old ghoul knight, scholar, war general and adept in forgotten magic. This folder contains the authored volumetric character, the original concept direction, the additional orthographic guide used for facial texturing, and the exact image maps consumed by the Blender authoring scripts. The separate Three.js review application loads a real exported mesh, not a 2D likeness.

## Contents

- `assemble.py` combines the three modules, sets up the articulated armature and studio, saves a packed editable Blender project, and exports a material-batched, embedded-texture glTF binary.
- `body.py` + `body-assets/`: sculpted articulated dark-metal armor, hands, armor details and procedural PBR maps.
- `head.py` + `head-assets/`: continuous organic cranial/neck sculpt, eyes, ears, layered swept hair, and the baked texture maps. `portrait-reference.png` is the original generated orthographic portrait used by the optional texture-bake routine; it is not interchangeable with the main concept.
- `regalia.py` + `regalia-assets/`: ray-sampled sash, layered sculpted cape and hip tabards, chained three-dimensional grimoire, parchment, pouches and original fabric/leather texture maps.
- `concept.png` (full-resolution approved art) and `concept.webp` (compact review image).
- `rig_check.py` and `check_glb.py`: offline articulation and glTF structure checks. `integration/` documents future motion retarget and lossless static hosting splits.
- The exact browser preview is a separate deliverable; keep its vendor and asset files together if copying it into `preview/`.

## Rebuild the character

Validated authoring environment: Blender **4.3.2**, Python, NumPy. Run from the extracted directory on a clean file system. Blender's build script resets its scene; do not launch it from an unsaved project.

```sh
blender -b --factory-startup --python assemble.py
```

Outputs next to the scripts:

- `marshal.blend` — editable scene, authored mesh parts, rig and packed textures.
- `marshal.glb` — exported static rest-pose character with embedded materials and named articulated node hierarchy; studio lights/floor excluded.
- `geometry.json` — authoring topology counts, height and rig names (pre-export mesh count; not the browser's exact triangle count).
- `render-hero.png`, `render-front.png`, `render-back.png`, `render-iso.png`, `render-face.png` — actual Blender studio renders.

Optional quicker review on POSIX shells:

```sh
QUICK=1 SAMPLES=12 RENDER_PERCENT=60 blender -b -t 4 --factory-startup --python assemble.py
```

`QUICK=1` limits rendering to the hero view; the Blender project and GLB are still written. The render engine is Cycles; default samples are 20 with denoising disabled for compatibility with Blender builds lacking OpenImageDenoise.

## Optional texture authoring

The checked-in images are the frozen runtime inputs. You do **not** need to regenerate them to rebuild the mesh. Regeneration is for development in a disposable copy and may produce different encoded bytes between Python/Pillow versions.

Install Pillow, NumPy and SciPy into a standalone Python environment:

```sh
python -m pip install pillow numpy scipy
python body-assets/make_materials.py
python body-assets/make_heraldry.py
python body-assets/make_scroll.py
python head.py --bake
python regalia-assets/make_textures.py
```

Generators locate their inputs beside the scripts, regardless of the working directory. Body heraldry and plate-weathering use `concept.png`; facial baking uses `head-assets/portrait-reference.png`. The head and regalia generators also emit unused intermediate/variant maps; assembler loads only the declared material inputs.

## Coordinate and articulation conventions

- Blender coordinates: metres; Z up, character front toward −Y, ground near Z=0. Positive X is the character's own left and negative X the character's own right.
- Export: glTF 2.0, Y-up with front toward +Z after the standard Blender basis conversion. Preserve rest matrices rather than assuming identical local Euler axes.
- Armature: `MarshalRig`. Fifteen nodes: `pelvis`, `torso`, `head` and left/right `upper_arm`, `forearm`, `hand`, `thigh`, `shin`, `foot`, each with `.L`/`.R` suffix. Mesh parts declare the `marshal_segment` custom property and are parented to the appropriate bone; export consolidates only matching material/segment groups.
- Cape and sash are torso-parented; pouches/book/hip tabards are pelvis-parented. Rigid group articulation is an authoring/inspection scaffold. Cloth deformation, actual weapon-grip IK, player gait adaptation and gameplay collision are separate engineering work.

## Verification

```sh
python check_glb.py marshal.glb
blender -b marshal.blend --python rig_check.py
```

`check_glb.py` checks the binary header, primitive triangle counts, material map and embedded image references, and named nodes. `rig_check.py` rotates isolated articulation groups by 15 degrees, verifies intended movement without unexpected group motion, then restores the bind pose.

After the separate Three.js viewer's `vendor/` tree is present at `preview/vendor/`, the offline rest-pose calibration can be run with Node.js:

```sh
node integration/calibrate-rig.mjs marshal.glb rig-calibration.json
```

For hosts with a per-file limit, the optional lossless external glTF split is:

```sh
python integration/split-glb-for-host.py marshal.glb preview/assets
```

The standalone viewer supports `marshal.glb` or `marshal.gltf` selected in its `assets/model.json`. Serve the viewer through HTTP rather than opening its HTML via a file URL. See `integration/INTEGRATION.md` for why the existing robot rig cannot be replaced by a simple asset swap.

## Art and asset provenance

The Marshal concept sheet and the facial orthographic guide are original, AI-generated visual references created specifically for this Iron Arena character direction. Their details informed the modeled topology, projected portrait texture and authored decorative motifs; the 3D asset was modeled with Blender geometry and original procedural materials. No game character mesh, external copyrighted game texture or recorded motion clip was imported. Any CC0 environment lighting/floor assets and vendored Three.js source used by the separate review viewer are documented with that viewer.

- Full-resolution concept SHA-256: `0003a4f396f549f7d2fafdaa4d173bf81dec6bbe09f8d86a1b682fbf53734f96`
- Head orthographic generator reference SHA-256: `e1a4e92d36907c2691c6ac00b6bb38091baa819fd33077c9a21b0ca98ae8b84e`

At source-package audit, all 47 image maps needed by the three modeling modules were present, decoded successfully, and matched their frozen authoring counterparts byte for byte (24 armor, 9 head, 14 regalia). The body path and standalone heraldry generator were made portable in this source package; actual model generation remains unchanged.

## Scope and known limits

This is a detailed **visual and articulation preview**, not an installed or playtested replacement for the live Praetor gameplay rig. The assembled model is a sculpted interpretation of the original concept, not a mathematically exact reproduction of a painted scene. Full animation retargeting, dynamic cloth collision, weapon clearance, game-scale visual parity and a physical iPhone performance check are still outstanding. Existing live gameplay remains unchanged.

### Final preview revision

The final cape assignment matches the concept's rear charcoal/red sides. The
`marshal-final.glb` is V4, derived from `marshal-v3.glb` by changing only
the exterior/lining material indices of the two cape mesh primitives.
All binary accessors and texture buffer views remain byte-identical.
The corresponding editable `marshal-final.blend` uses the same assignments.
The source in `regalia.py` has been amended to achieve this on a clean rebuild.
See `patch-cape-materials.py` for the exact narrow revision; don't rerun it
unless reproducing the earlier V3 to V4 transition. `studio-review.py` is an
optional offline render of the exact geometry under warmer lighting.

The audit verdict is **a genuine interactive concept preview, partial visual
match**, not literal 1:1 nor a game-ready replacement. The game itself remains
on its existing build and version. Rig isolation passed for nine bones, but
full movement, weapons, cloth deformation and physical iPhone tests are
separate work.

### Reproduce the exact published model and preview

Run `python reconstruct-model.py` to concatenate and hash-check the
Git-tracked model parts. Then run
`python integration/split-glb-for-host.py marshal-final.glb preview/assets`.
From `preview/` the resulting nineteen runtime files must match
`../preview-runtime.sha256`. Serve that directory with an HTTP static server.
No game modification is required.
