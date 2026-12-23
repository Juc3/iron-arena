# Supplemental geometric QA research: fixed-ray parity is not a full collision oracle

2026-12-22, exact frozen original meshes and vendored Three.js r180. This is **future diagnostic evidence only**, not an alteration of the current accepted regression gate.

## Evidence

1. Analytic two overlapping closed cubes: a point strictly inside both has oriented winding 2, while a combined-material fixed ray reports outside and alternate ray directions disagree (3 of 6 say inside). Even/odd parity treats overlapping positive shells as XOR rather than their union. In an open cube proof, the generalized winding may be fractional (~0.49 near opening, ~0.84 inside) and ray outcomes vary; classify this topology uncertain instead of declaring outside.
2. Exact Standard torso+hips 12 material batches, welded by 1 micrometre coordinate for topology inspection: 99 connected components, all closed and oriented positive, no open/nonmanifold/reversed edges under that diagnostic. Small random sample of 288 bbox points, 286 distance-filtered trusted: one fixed-ray false negative in overlapping graphite components, winding 2 and distance to actual surface ~11.9mm; all 6 parity directions outside. This reason is independent of ray direction.
3. Exact Ultra is in-plane subdivision with shared-edge T-junction topology. Naive welded edge incidence reports many apparent open edges/components; that does not imply a physical hole. Pair test with identical actual Standard and Ultra local coordinates (200 points per material batch, 2,400 total): zero winding classification mismatch, zero fixed-ray tier mismatch, maximum |wStd−wUltra|1.49e−6. Of 2,354 trusted Standard closed and away-surface points, both tiers have 14 fixed-ray false negatives (13 torso graphite, 1 hip graphite), minimum actual surface distance ~6.1mm. Standard topology + proven in-plane equivalence can serve as trust basis for Ultra until a T-junction-aware topology reconstruction is implemented. Do not silently declare every future mesh equivalent: actual tier geometry source, source hash and paired geometry checks are necessary.
4. Independent sibling gait research measured actual torso titanium 37 oriented islands, examined exact adversarial roll/ready fixed-ray flags with multiple directions, nearest surfaces and robust winding; those disputed points were outside actual mesh. The conservative dock-only shield choice remains in the final candidate because the strict old gate was not weakened.
5. Analytic perpendicular closed thin boxes (2×.2×.2) and (.2×2×.2) through the same center overlap by .008 m³, but **zero vertices of either mesh inside other** by the exact frozen fixed-ray helper. Robust winding applied only to vertices also misses that type of crossing. Full clearance needs actual triangle-surface checks as well as containment. AABB broadphase alone is not proof.

## Recommended future pipeline

- Keep today’s old probe and its regression output as an immutable baseline while building a separate diagnostic oracle. Do not replace gate merely to make a candidate pass.
- For authored closed positive components, classify actual material-batch union with solid-angle generalized winding (analytically split components; distinguish deliberately inverted cavities if any). Before trusting classification, verify source orientation/closure or an independently proven same-surface tier correspondence. For unknown/open/self-intersecting surfaces flag uncertainty instead of treating a fractional winding threshold as certain.
- Evaluate signed distance/nearest surface on disputed points; retain exact local coordinates, pose identifiers, source hash and mesh names, not just a first-failure string. The research diagnostic records multiple rays, winding, per-component weights and closest point distance.
- Add actual triangle-triangle BVH surface intersection in both directions, and deformed vertex containment. Exempt only named, intentionally adjacent mechanical joints/prop-grip contact zones, not complete arm or material buckets. Compare exact baseline and candidate, including all observed pairs, not first collision only. A real overlap is still a regression regardless of narrower parity probes.
- Future skin rigs must evaluate deformed positions (Three.js SkinnedMesh.getVertexPosition), including moving bounds. Static bind geometry is not valid for clearance or floor checks.
- Benchmark CPU cost on actual GLBs and fixed render scenarios; the current projection-grid optimization is already exact for its fixed ray. A general BVH may accelerate robust closest point, ray and surface queries, but must be validated against exact primary kernels first and remain test-only unless needed by gameplay. Existing source is not changed. Primary open-source candidate Three Mesh BVH offers local-space closest point, geometry intersection/shapecast and SkinnedMeshBVH, but no new dependency was installed in this research.

## Primary references

- Jacobson, Kavan, Sorkine-Hornung, [Robust Inside-Outside Segmentation using Generalized Winding Numbers](https://igl.ethz.ch/projects/winding-number/) (SIGGRAPH 2013). Solid-angle winding generalizes to non-ideal mesh input; this pilot deliberately restricts trust to known closed oriented components and away-boundary samples.
- Woop, Benthin, Wald, [Watertight Ray/Triangle Intersection](https://jcgt.org/published/0002/01/05/) (JCGT 2013). Relevant to edge/vertex robustness; it does not itself resolve parity XOR across overlapping closed shells.
- [libigl signed-distance API](https://github.com/libigl/libigl/blob/main/include/igl/signed_distance.h) and [tutorial](https://libigl.github.io/tutorial/), primary implementation references for winding/signed distance.
- [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) and [API](https://github.com/gkjohnson/three-mesh-bvh/blob/master/API.md), candidate accelerated spatial/surface helper; evaluate license/version and exact behavior before adoption.

Reproduce from isolated project root with the actual vendored Three.js and GLBs:
```
node audit-volume-winding-diagnostic.mjs
node audit-volume-tier-winding-paired.mjs
```
Raw outputs and scripts retain the evidence; no production source or runtime dependency changes.
