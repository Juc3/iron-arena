# Iron Arena · Relic art studies

These are original nonfunctional video-game props for visual development. Neither object exists in the game’s playable build; no equipping, attack inputs, gameplay logic, collision, or hitboxes are provided. The strange gaps, levitating parts and glowing rings are intentional.

| Study | Read from a distance | Read up close |
| --- | --- | --- |
| **Split Halo** | Tall split ceramic silhouette, like a broken gate held together by light | Raised graphite panels, brass vents, asymmetrical-facing seams, cyan aurora inlay |
| **Twin-Orbit Censer** | Circular emitter with four outward ceramic fins | Two broken orbit rings, violet emitters around the ring, separate dark core |

The [official Elden Ring Tarnished Edition starter guide](https://en.bandainamcoent.eu/elden-ring/news/elden-ring-tarnished-edition-starter-guide) describes contrasting equipment families, including greatswords and focus staves. The [official Warrior art page](https://en.bandainamcoent.eu/elden-ring/elden-ring/characters/warrior) shows a silhouette organized around curved blades. These provided a design lesson, not assets: distinguish a broad slab silhouette from a circular-focus silhouette before adding ornament. No publisher models, textures, marks or animations are included.

## Use and validation

- Mobile GLBs are the conversion candidates. They use one render primitive per material (at most five), no textures, no external files, and embedded physically based materials.
- Master GLBs retain higher bevel, curve, and detail density. If archived as `*.glb.gz`, decompress to `*.glb` before importing into Blender. Do not ship the master in the mobile game.
- Both models use glTF Y-up, with the fictional hand/anchor point at the origin. Relative proportions are game-scene choices; these are not physical fabrication files.
- Regenerate all four with `blender -b -noaudio --python-exit-code 2 --python generate.py`. Run `python3 audit.py` to verify binary headers, embedded buffers, normals, meshes/material batches, finite bounds and LOD reduction.
- A future in-game version should import a mobile GLB only where it is needed, profile an actual iPhone, and keep visual authoring separate from gameplay.
