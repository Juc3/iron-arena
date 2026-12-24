# Marshal V12 runtime integration: exact pack and sizing

Scope: presentation-only integration against exact Effects Refinement preview (`8e8918201aa72d1249400c87f4a3ca1194f163ae`); no live publication. Original human artist source remains intact.

## Derived artifact

- Source `../marshal-body-v12-assembly/marshal-complete-v12.glb` SHA256 `63a8cc16e57af126198fa8e22eb64a0fc7722b35f5550b68b0c4c17541793b64`.
- `marshal-runtime-packed.glb` SHA256 `7f3dd07c97df193b9ac5104cf9bdfee7e89a0f1dd258e24428d6887bd79d0ddc`, 51,270,888 bytes; 487,000 triangles, 63 primitives, 53 bones. Exact source vertex/index checks, material cohorts, sparse cloak morphs and original bind matrices retained. Only hidden inspection removed. No decimation or texture resampling.
- Runtime split bins concatenate byte-for-byte to this hash. `armor-controls.json` copied byte-for-byte from exact `marshal-armor-controls.json` and includes this packed hash.
- `pack_runtime.py`, `packing.log`, `marshal-runtime-packed.report.json` contain exact reversible source ranges. `make_controls.py` derives 175 independent logical armor pieces in 25 regions; `marshal-armor-size.js` applies range-scoped uniform scale in glTF bind coordinates. `test-armor-size.mjs` / `armor-size-test.log`: 978,528 coordinate assertions, exact original positions restored, no cumulative drift, 40 working mesh batches and 1,957,056 baseline position bytes copied.

## Memory / runtime caution

41 unique source images: 18 JPEG RGB and 23 PNG (7 RGBA); 11 normal images estimated 65.33 MiB RGBA8+mips, 22 color 155.33 MiB, 7 metallic/roughness 58.67 MiB, one shared metallic/roughness/occlusion 12 MiB. Total unique decoded RGBA8 plus full mip pyramid estimate 291.33 MiB; naïve independent 44 texture object allocation 355.33 MiB, because three duplicate 2K sources have semantically identical but differing sampler IDs. Three r180 GLTFLoader caches source images and clones texture objects; backing storage may be reused. These are estimates, not measured Safari memory. No KTX2 encoder/transcoder/loader available in existing setup; do not silently substitute low-resolution assets. A version-pinned KTX2 path would require separately approved implementation, alpha coverage, normal integrity and live mobile GPU visual/performance qualification.

Runtime loader streams seven chunks into a fixed allocation, checks byte lengths and SHA-256, and bounds startup fetch/parse race to 60 seconds. Error path retains the previous hero, displays a status and retry. Already-running image decode is not cancellable by the timeout race; GPU upload / subsequent context loss is separate. All source images retained; no new third-party installations.

## Fit and ink integration audit

- Debug controls preserve body scale ±3%, each region and logical piece ±15%; changing both compounds to 132.25% before body. Default pose/clearance certification cannot extend to arbitrary debug fits. Reset exact baseline geometry and original body scale; no weapon/combat state edits. Metadata SHA binding and isolated corruption-tolerant settings restore recommended to runtime lead.
- Reviewed runtime `marshal-ink.js`: skinned alpha-aware mask, white `outgoingLight` after original mask alpha test, per-frame cloak morph target sync are implemented (fixed previously dark atlas colors causing mask false contours). Separate unused outline experiment in this folder is not a production artifact.
- Browser rendering and animation positional/clearance audits belong to independent runtime/browser specialists. Actual phone sustained frame rate, thermal memory/driver behavior and extreme armor debug fits remain unverified.
