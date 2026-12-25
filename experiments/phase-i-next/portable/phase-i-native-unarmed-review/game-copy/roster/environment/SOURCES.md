# Foundry Court materials

**Stone Block Wall**, by **Amal Kumar**, published by **Poly Haven** under **CC0**:
https://polyhaven.com/a/stone_block_wall · https://polyhaven.com/license

Diffuse, OpenGL normal and roughness from the 1K JPG download set, from the publisher's
asset API at https://api.polyhaven.com/files/stone_block_wall .
Official downloads checked against the API's MD5 checksums before locally resizing
to 768 × 768 for diffuse and tangent-space normals and 512 × 512 for roughness. The 768 px versions are derived from the publisher’s original 1K maps, not upscaled from the old 512 px versions. Metadata was stripped, and every map is served from the game origin only.
The renderer uses a locally generated color texture before load and if file loading fails.
All other arena geometry, material textures, and markings are original procedural work.

Architectural revisions preserve the existing original arena footprint. The fitted vaults, spandrels and footing use the game's procedural geometry rather than downloaded meshes.

## Carved limestone

`carved-limestone.webp`: original 512 × 512 tile baked with
`python art-tools/make-carved-limestone.py` (Pillow), with layered sediment bands,
low-frequency color variation and sparse abrasion. It replaces the placeholder
image in the existing limestone texture after load, without adding any material
or sampler. The photographed wall surfaces retain their separate CC0 maps.

Raised pilasters, dentil cornices and cast hinge brackets use existing instanced
batches following the [Three.js InstancedMesh reference](https://threejs.org/docs/pages/InstancedMesh.html).
