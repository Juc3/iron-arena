# Iron Arena offline motion review (Three.js → Blender)

This is an **offline, original-art review tool**, not a replacement for the browser's procedural constraints. On a machine with Node and Blender 4.3 or compatible:

```sh
node art-tools/motion-review/export-motion-review.mjs /tmp/iron-motion-review
blender -b --python art-tools/motion-review/build-blender-review.py -- /tmp/iron-motion-review/motion-review.json /tmp/iron-motion-review/review.blend --cpu-review
```

Optionally append one or more action IDs to limit export. Use `--fixed` for actual 60Hz combat frame samples and exact hit-eligible tick markers, `--all-specs` for links and charges as well as original moves, and `--variant=0|1|2` to select performance A/B/C. With fixed mode no damage is resolved; the review simply samples the genuine attack clock. Default mode samples deterministic authored phase progression. Each action has its own scene, original articulated mesh hierarchy, materials, props and linkage instances, 60 fps sampled keys, phase markers and contact windows, with four studio angle cameras, floor plane and lighting. Exact local and world transform verification occurs in Blender at every native sampled key. Source code and roster SHA-256 hashes travel in the review to identify the source.

The Blender review is editable: ordinary named TRS pivot channels use standard location/quaternion/scale curves; a two-transform decomposition preserves any affine/sheared runtime pivot. Inspect at native frames. In-between interpolation is *not* a replacement for live IK; the runtime retains foot and hand constraints. The export intentionally uses original Standard roster, no copied commercial motion data or external models, and creates no shipped startup assets. Texture/lighting presentation is simplified for animation inspection. The optional `--cpu-review` uses Cycles CPU for environments without a functioning headless GPU; omit on an EEVEE-capable machine. The compressed review remains editable. Blender review `.blend` and JSON are generated outside `dist`, so phone downloads do not grow.

Primary workflow references: [Blender Python API](https://docs.blender.org/api/current/), [Blender procedural animation review skill](https://github.com/remi-kailli/blender-procedural-animation-skill), [Three.js r180](https://github.com/mrdoob/three.js/tree/r180), [glTF 2.0 specification](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html).
