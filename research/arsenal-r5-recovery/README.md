# R5e Arcana reconstruction and independent recovery evidence

These tools and reports supplement the retained R4 source and final recovered R5e runtime. They document a new post-interruption reconstruction, not a substitute for the original 96-command run. The five GLBs are byte-identical to the original R5e export; the aggregate Blender archive is a distinct serialization of the same artifact data. See the editable-source README for checksum and archive reconstruction instructions.

## Reproduce

In a separate disposable copy of the final game tree, containing `dist/` and the existing `art-tools/arsenal-arcana` scripts:

1. Replace the R4 `art-tools/arsenal-arcana/export-glb.py` with the provided tool update (supports new R5e material roles `sourceCobalt`, `sourcePageDim`, `sourceTrim` using exact source parameters).
2. `node audit-arsenal-arcana-bake.mjs` (retains original authored-vs-packet gate; writes a new report).
3. `node art-tools/arsenal-arcana/export-scene.mjs scene.json` then `python art-tools/arsenal-arcana/export-glb.py scene.json dist/arsenal-textures/arcana editable-r5-reconstructed`.
4. `python art-tools/arsenal-arcana/audit-editable.py scene.json editable-r5-reconstructed editable-parity.json`.
5. `blender -b --threads 2 --python art-tools/arsenal-arcana/export-blender.py -- editable-r5-reconstructed`.
6. `blender -b editable-r5-reconstructed/Iron-Arena-Arcana.blend --threads 2 --python art-tools/arsenal-arcana/audit-blender.py -- blender-reopen.json`.
7. Copy `tools/verify-materials.mjs`, `tools/verify-materials.py`, `tools/verify-blender-packing.py` into the disposable project root, then `node verify-materials.mjs && python verify-materials.py`; `blender -b editable-r5-reconstructed/Iron-Arena-Arcana.blend --threads 2 --python verify-blender-packing.py -- editable-r5-reconstructed`.
8. `node tools/audit-arsenal-r5-recovery.mjs PROJECT_ROOT report.json` (or place the script anywhere and pass the actual game root as first argument). The exact runtime inventory makes this revision-specific: it is expected to reject later changes.

Prerequisites: Node.js 24, Python + Pillow/NumPy, Blender 4.3.2. The verification imports existing pinned Three.js r180 from `dist/`; no network/model downloads required. All original references and runtime bytes remain unchanged.

## Reports

- `bake-parity.json`: deterministic authored vs exact R5e packed mesh hierarchy, attributes, bounds and index, invalid packet rejection.
- `editable-parity.json`: GLB geometry/indices/UVs, embedded texture presence, transforms, clean metadata and hashes.
- `editable-material-parity.json`: all 28 embedded map occurrences decoded pixel-identical, runtime PBR scalar values maintained (ordinary glTF conversion limits noted).
- `runtime-materials.json`: actual runtime roles and factors independently read by Three.js.
- `blender-reopen.json`: 41 meshes, 15 named empties, 28 packed maps, 30 materials, no external libraries or text blocks; relative paths.
- `blender-packed-parity.json`: packed texture byte multiset exactly matches the exported GLBs; exact five model triangle counts.
- `metadata-scan.json`: decompressed raw Blender metadata scan, no workspace paths, private URLs or token-like strings.
- `r5-recovered-runtime-regression.json`: exact 258 files and 35,800,063 bytes, all 120 focus combinations and 10 qualifying cooldown reductions, five Heavy gzip/raw byte parity checks, five Arcana R5e packets and actual cue/mesh hydration checks. No browser/physical-device claim.
