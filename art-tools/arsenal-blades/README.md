# Foundry blade prop art pipeline

These five original fictional game-art props were authored from five original
generated concept/model-reference sheets. The references and whitebox forms
predated model reconstruction. The visual objective is to preserve the artist's
silhouette, ornament, layered materials, and clear three-dimensional depth while
respecting Iron Arena's existing mobile rig and visual style. Shapes are
game-art distances only, not real-world designs or manufacturing instructions.

## What matches the references

- **Sunken Crown:** burgundy cathedral body, four actual Gothic apertures,
  crown medallion raised in relief, fine cyan seam, curved textured grip.
- **Ashglass Crescent:** aqua inset, curved main silhouette, ivory fan,
  aged bronze shoulder relief.
- **Oathglass Rapier:** open polygon cage, separately faceted pale star,
  ivory finial with a distinct rear texture.
- **Eclipse Talon:** opposing mirrored pair, real curved hook silhouettes,
  raised bronze medallion, magenta veins and dark wrap.
- **Thornwheel:** real open halo, stepped curved blade silhouette, blue
  glass-like inset, red wrap and bronze banding.

The artwork determines the front outlines, manually identified cutouts, and
side profiles. Physical-model equivalence to a generated picture is neither
claimed nor possible for unseen views: the reverse and underside are restrained,
coherent artist reconstructions, with the original rig's grip clearance kept.
R7 refined side depth, rounded grip profile, projected wrapped texture, neutral
aperture walls and raised geometric medallions. R8 adds strict packet validation; R9 bounds hung model packet fetches.
Neither changes geometry or textures. Surface atlases use the original concept art's visible colors and detail;
normal, roughness, and metalness maps are visual approximations, not recovered
material measurements. Actual studio and phone-width rendered audits inspect
all angles. No licensed game assets or proprietary art are imported. The
generated originals and self-authored derived meshes/atlases are retained
separately from game runtime.

## Build from art (offline)

Requirements: existing Three.js r180 vendor module from this repo; Python with
Pillow, NumPy, SciPy; Node 22+; optional Blender 4.3+ for editable project and
standalone glTF binary exports. The five source PNGs are supplied in the source
archive; if checked out separately, direct `IRON_BLADE_ART_SRC` to the folder
containing those original files.

From repo root:

```sh
# This writes a temporary procedural source, not the deployed runtime.
python art-tools/arsenal-blades/build-module.py \
  --output /tmp/arena-blades-concept.mjs

# The compact static module is retained in /tmp for audit only.
IRON_BLADE_RECORD_DIR="$PWD/dist/arsenal-models/blades" \
  node art-tools/arsenal-blades/export-geometry.mjs \
  /tmp/arena-blades-concept.mjs /tmp/arena-blades-packed.js \
  /tmp/arena-blades-scene.json

# Original art crop projection, nearest-pixel margins, side/grip maps.
IRON_BLADE_ART_SRC=/path/to/concept-pngs \
  python art-tools/arsenal-blades/bake-textures.py

# Lazy runtime and exact offline geometry remain separate.
cp art-tools/arsenal-blades/runtime-template.js dist/arsenal-blades.js

# Optional, outside dist; editable originals don't load on startup.
blender -b --python art-tools/arsenal-blades/export-blender.py -- \
  /tmp/arena-blades-scene.json dist/arsenal-textures/blades /tmp/blender-output
```

The exported project uses separate editable material meshes. Geometry/texture
export is self-contained: one packed .blend and five independent glTF 2.0 binary
files with embedded images. Standalone exports preserve triangle counts and
visual axes; runtime mirrored instances share geometry and materials.

## Runtime limits and verification

| Prop | Triangles | Draw meshes |
|---|---:|---:|
| Sunken Crown | 11,452 | 5 |
| Ashglass Crescent | 9,896 | 4 |
| Oathglass Rapier | 4,042 | 6 |
| Eclipse Talon | 6,174 per instance | 4 each |
| Thornwheel | 5,996 | 4 |

- Model assets: approximately 659 KB total compact records, loaded only by
  selected prop (none on startup); a mirrored pair reuses exact geometry.
- Texture atlases: about 548 KB compressed across all 31 maps, down from 787 KB
  in R5 (30% less). Estimated decoded full-mip allocation is 21.5 MiB across all
  five vs 41.3 MiB before; only selected/retained props are fetched.
- Exact offline reconstruction produces all five model records bit-for-bit.
  Quantized position precision is within 1e-6 scene unit; decoded normals are
  normalized, UV precision is 16-bit. Welded geometry has no non-manifold,
  inconsistent winding or degenerate triangles in the verified candidate.
- Actual corrected mounted rig tests loaded and verified real Praetor Standard
  65,552 and Ultra 131,104 triangles: 280 dense samples / 392 grip stations
  each with zero flags. Expanded tests covered 820 poses and 1,148 grip
  stations per tier (three animation variants, stationary and real gait,
  component checks), zero flags including new-only, max grip error 8.01e-16
  scene unit. These are sampled tests, not continuous collision proof.
- Browser primer test covers no model startup requests, per-ID lazy load,
  deduplicated concurrent requests, mirrored resource reuse, retry after HTTP
  failure, 15-second hung request timeout, packet mismatch, truncation and
  malformed varints. Failure preserves
  previous successful selection through the armory/equipment transaction.
- Standalone Chromium software rendering supplied 31 views (front, profile,
  three-quarter, reverse, underside, game distance and paired instance).
  Browser rendering checks distinguish controlled neutral studio from actual
  in-game lighting; actual physical iPhone performance remains unverified.

Use `node art-tools/arsenal-blades/audit-primer-browser.mjs dist` with
Playwright Chromium installed (set BROWSER_BINARY to an explicitly available
binary if needed). Use `node art-tools/arsenal-blades/render-review.mjs /path/to/screenshots` to generate comparison angles; it runs real software
WebGL rendering with selected prop textures. The independent integration
fixture checks mounted poses and the actual game's controls/appearance.
