# Effects Lab: original elemental VFX (0.0.2)

## Reference and design
The owner supplied a short animated swatch-grid reference: clustered ice crystals, irregular electrical branches, orange flames and hot cores, purple void wisps, green aura/rune columns, circular shields and compact smoke/ember bursts. This is a visual quality reference only; no footage, proprietary sprite, waveform or texture is redistributed.

Three.js r180 remains the runtime. The approach is bounded real 3D facets plus analytic layered surfaces, not a full-screen particle compositor or physically simulated volumes. Primary references:
- [Three.js Material](https://threejs.org/docs/pages/Material.html): compile hooks, custom program cache keys, transparent double-sided single-pass mode.
- [Three.js InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html): pooled instance transforms, matrix update flag, many objects per draw.
- [Three.js r180 custom particle attributes example](https://github.com/mrdoob/three.js/blob/r180/examples/webgl_buffergeometry_custom_attributes_particles.html): bounded point particles and per-particle attributes.
- [Apple WWDC: Optimize Metal Performance for Apple Silicon](https://developer.apple.com/videos/play/wwdc2020/10602/): mobile GPU bandwidth and frame efficiency; avoid a large added fullscreen pass.

## Implementation
- Six elemental palettes (fire, frost, storm, void, verdant, gold) serve the fifteen relics. Analytic UV shapes deliver feathered contours, white-hot cores, crescent ridges, radial fractures, direction-aligned bolts, staggered shield cells, flowing bands, and irregular flame wisps. Cel quantization is uniform-gated. Existing boundary and color conversion hooks retained. No new texture, post pass, dynamic light, gameplay readback or gameplay authority.
- Confirmed impacts retain four reusable lanes (two per side), each using one instanced 3D chip batch, analytic contact surface and pooled point batch. Four to twelve asymmetric ember/smoke/dust points complement directional chips; frost accents produce longer shards. Piercing traces align along real world heading. Whiffs do not emit contact effects. Reduced motion leaves a stationary local mark.
- Arc Moths and Kiln Halo use six prebuilt physical motif geometries each: frost and amber grouped five-sided faceted prisms; other motifs irregular crossed electrical, flame, void and green-aura wisps. Arc Moths retain measured spark paths and ground contact discs. Kiln Halo retains its authoritative expanding ring. Furnace Waltz retains its exact moving sector and stationary quiet-mode range reference. Raised irregular crests and shader variation distinguish effects without increasing gameplay reach.
- Arc Lance adds crossed procedural arc layers while retaining its directional projectile. Flux Pin retains its target seal. Temper Shell uses a translucent segmented envelope. Wind-up seals stay attached to posed focus and contract on original authoritative wind-up. All six protocols preserve quiet cues.
- Depth testing and occlusion remain enabled. Transparent meshes use forceSinglePass and depthWrite false. Runtime passes selected equipment and cel mode without changing motion family IDs.

## Self-audit
`node audit-elemental-fx.mjs` exercises 1,440 area cast presentation states across all fifteen relics, all three area protocols, normal/quiet and original/cel modes. Checks static geometry pools, UV attributes and shader hooks, finiteness, no mutation of spell state, preserved radii, six palette/motif distinctions, stationary reduced-motion marks, and cleared effects.
- 13 AoE mesh objects, max five nominal actual visible draws, quiet max two; peak 1,016 visible AoE triangles.
- 14 legacy spell mesh objects unchanged; up to twelve simultaneous contact draws (four lanes × three), ≤12 points per lane.
- Spark motifs local horizontal radius ≤0.875001, height 0.5428–0.9091m; local x/z scale is the existing 0.22m spark radius. Halo motif normalized radius ≤1.118001 against original outer band 1.17; height 0.8192–1.2837m, independent of radial scale.
- 25 actual material/UV hook checks; these verify shader contracts, not GPU linking. Separate Mesa/actual WebGL audits validate shader rendering.
- Existing tests passed: paired/quiet contact FX, armory contract, 732 area frames, 366 duplicate-render states/1,464 repeat frames without extra writes, 135 area time-equivalence cases/46,560 frames, 600 posed-rig origin samples, spell visibility/geometry and 12 area focus cue cases.
- Actual phone-sized software browser visual audit found raised accents needed stronger silhouettes; final revision increased vertical irregularity and physical facets without raising draw/triangle maxima or gameplay reach. Physical iPhone FPS, thermal behavior and art fidelity still require direct user testing. No true volume simulation or ray tracing claimed.
