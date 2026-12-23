# Original Arcana R5e editable art (recovered final runtime)

These are independent, offline editable visual art exports of five fictional Iron Arena focus artifacts, based on the released R5e authored geometry and concept art. They are not loaded by the running game. All five individual GLBs reproduce the original R5e pre-interruption GLB SHA-256 values byte for byte. The aggregate Blender file was reconstructed using the same portable exporter and Blender 4.3.2; its serialization SHA is new, while mesh triangle inventory and packed map bytes match the same GLBs exactly.

The five GLBs can be opened separately in Blender or another glTF 2.0 viewer. The combined Blender file is stored as numbered parts to accommodate transfer limits. From the directory containing the parts, reconstruct the archive using:

```sh
sha256sum -c SHA256SUMS.txt
cat Iron-Arena-Arcana.blend.part-00 Iron-Arena-Arcana.blend.part-01 Iron-Arena-Arcana.blend.part-02 Iron-Arena-Arcana.blend.part-03 Iron-Arena-Arcana.blend.part-04 > Iron-Arena-Arcana.blend
sha256sum -c BLENDER-RECONSTRUCTED-SHA256.txt
```

Every map is embedded in the individual GLBs, and packed in the Blender archive. Geometry is editable, indexed 3D with separate named groups and local motion pivots; the gameplay motion remains procedural in Three.js, not baked as Blender animation clips. Paired Thunder Reliquary has display-only spacing in the standalone file. Render lighting, tone mapping, and game-specific materials do not map identically between platforms. As in the original export workflow, procedural bump is converted to an approximate normal map; glTF uses standard PBR and clearcoat factors, not game environment-map intensity or necessarily its nondefault refractive index. The source art is a visual reference, not a source of real-world fabrication dimensions.

| Model | Triangles | Meshes | Embedded maps |
|---|---:|---:|---:|
| Glass Choir | 15,092 | 6 | 5 |
| Cinder Orrery | 24,512 | 10 | 5 |
| Null Canticle | 23,428 | 5 | 5 |
| Sable Codex | 24,588 | 8 | 8 |
| Thunder Reliquary (pair) | 21,872 | 12 | 5 |

Verification: exact R5e procedural source vs packed geometry across every named node, transform, attribute array, bounds and index; exact GLB readback (UV convention converted consistently); embedded maps decoded pixel-identical for all 28 occurrences and material scalar factors checked. Blender archive reopened with 41 meshes, 15 named empties and 28 packed images; all packed image bytes exactly match GLB embedded images, and all five triangle counts are unchanged. No external library or text script dependencies; relative resource paths and raw decompressed metadata scanned clean. Original five high-resolution art reference sheets remain in the repository concept archive. The game uses separately optimized lazy-loaded runtime packets; none of these authoring files is a startup asset.
