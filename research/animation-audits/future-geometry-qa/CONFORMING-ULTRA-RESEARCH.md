# Future conforming Ultra generation study (offline, Dec 22 2026)

The existing Ultra pass doubles each Standard triangle in-plane by independently selecting its longest edge. Adjacent faces do not necessarily choose their common edge, producing T-junctions/nonconforming topology even though original visual bounds remain unchanged. **No asset or runtime change was made by this study.** It is a future geometry-authoring decision, not a claim of higher visible detail or a fix already in the playable build.

Primary source references:
- W. F. Mitchell, *Newest Vertex Bisection* §2.2, NIST author's paper https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=919792 — compatible triangle mates share the refinement edge; extended dual graph includes boundary-side nodes and adjacency around boundary loops; informs our offline matching construction.
- M. X. Goemans / Y. Zhao, MIT 18.438 lecture 4, https://math.mit.edu/~goemans/18438F09/lec4.pdf — every bridgeless cubic graph has a perfect matching. The proof's graph assumptions must be measured, not assumed for arbitrary art assets.
- NetworkX official maximum-weight matching docs https://networkx.org/documentation/stable/reference/algorithms/generated/networkx.algorithms.matching.max_weight_matching.html — an off-line weighted blossom algorithm alternative for globally improving quality against the current bounded local polishing method. Not installed/imported in this prototype; no new dependency in browser.

## Actual source and checks

All six current original Standard GLBs were read, not altered. 212 material primitive slots, 144,440 triangles total. Independent research lead confirmed no coincident shared edges across distinct material primitives within any rigid group of these exact assets after 1µm positional weld. Per-primitive processing is appropriate here; future shared cross-material edges need group-wide matching with material/UV attribute separation kept at export.

Method A (uniform one split per face): construct face adjacency from welded position edges. Reject source degenerate/nonmanifold/reversed edges. Open source boundary vertices must each have two boundary neighbors; introduce one dummy graph node per original boundary edge, connected to its incident face and neighboring boundary nodes. Find maximum-cardinality matching by deterministic greedy start + augmenting paths/odd-cycle contraction. The custom offline implementation matched brute-force maximum cardinality on all 33,867 simple undirected graphs with 1–6 nodes. Prefer weighted face-pair split quality; bounded alternating-cycle flips retain perfect matching while improving the objective (900 flips on entire roster). Two Praetor Float32 sliver edge choices rejected up front because a child was degenerate/reversed after actual representable midpoint rounding; a full valid matching still exists. Each matched face pair picks the same shared edge; a matched face-boundary node bisects that physical boundary edge. Every real face gets exactly one midpoint and two children. Original attributes kept in memory, new per-index UV/normal/position/custom attributes interpolated with normalized normals; duplicate seam indices may create separate attribute midpoints, with identical welded positions. No GLB export implemented here.

Method B (aggregate-only exact 2×): pick half the faces within each even-count primitive for a safe interior centroid split (1→3), other half remain unchanged. Rank candidates by addition to total normalized triangle shape quality; filter collapsed/reversed/coincident centroids. This preserves every original shared edge and physical boundary. Nonuniform refinement is simpler and avoids an edge-matching dependency. Every tested primitive has an even face count; odd primitives in future would require aggregate budget allocation at model scope.

| Metric | Existing independent longest edges, recreated | Face-dual matching | Selected interior centroids |
| --- | ---: | ---: | ---: |
| Original triangles | 144,440 | 144,440 | 144,440 |
| New triangles | 288,880 | 288,880 | 288,880 |
| Matched/valid output slots | not conforming | 212/212 | 212/212 |
| Raw output boundary edges | 131,832 | 190 (original 124 plus 66 physical boundary bisections) | 124 original edges preserved |
| Original open boundary loops | 20 | 20 retained | unchanged edge set |
| Internal unmatched midpoints/hanging edges | many | 0 | 0 |
| Nonmanifold edges | 4 | 0 | 0 |
| Degenerate output faces | original release gates previously passed; this reconstruction reports separately | 0 | 0 |
| Mean normalized triangle quality (1 equilateral) | .46285 | .40788 | .40699 |
| Very narrow faces, quality < .01 | 583 | 2,477 | 588 |

Per-asset exact counts: Praetor 65,552→131,104; Kilnback 8,400→16,800; Loomstalker 8,448→16,896; Trunnion 19,472→38,944; Bell Rook 20,344→40,688; Lantern Ray 22,224→44,448. Rook's two loft shells and two cable springs each have original 24 boundary edges; Ray's two plate meshes each have 14. No arbitrary cap or hole filling. All closed source primitive blocks remain closed after matching; original physical openings stay openings. No reversed winding, welded shared position mismatch or collapsed output triangle on either conforming alternative. Tiny authored source slivers can have high relative area sensitivity under Float32 midpoint; absolute error and degeneracy are tracked, not ignored. Weighted matching is local/stochastic-free and **not globally optimal**; further weighted search can improve it, but independent longest selection is not a valid conforming benchmark without additional splits.

## Recommendation for next rig development

If exact in-plane 2× aggregate is the only requirement, method B is my first practical choice: same count, topology, bounds, original physical boundaries and near-legacy sliver count, simpler offline tool. If uniform bisection across every face is required, method A is proven feasible for all current assets, with a clear triangle quality tradeoff. For either approach, production requires actual GLB writer integration, preservation of node/material/primitive hierarchy, exact per-vertex attributes/math including tangents, repeated tier-swap and runtime grip/collision tests, render comparisons of both LODs, file size/load/FPS check and real iPhone smoke. Current study only builds and evaluates in-memory triangles and attributes; **no asset exported, no visual gain measured, not a shipped upgrade**. In-plane subdivision alone won't make a silhouette or material richer; meaningful visible Ultra quality needs authored Blender bevel/sculpt/texture additions, carefully tested against mobile draw/mesh budgets.

Run (from a Node environment with checkout available):
- node audit-conforming-double.mjs /path/to/checkout
- node audit-conforming-centroid-double.mjs /path/to/checkout
Optional QA_MODEL=praetor etc selects one original source asset.

Detailed outputs: conforming-double-roster-results.json, conforming-centroid-roster-results.json.

### Subsequent quality-floor alternative

A third offline variant constrains the perfect matching per component to avoid any additional q<.01 children relative to that face's best split choice. If the strict subgraph has no perfect matching, the component falls back to a large explicit penalty per extra narrow child plus bounded alternating-cycle improvements. All 212 slots still conform exactly to 288,880 triangles, 190 expected physical boundary edges/20 loops, 0 degenerate/nonmanifold, and no reversed winding. 891/905 source components could be matched in the strict subgraph; only 14 required relaxation. Compared with unconstrained quality-selected face-dual matching, narrow-child count drops 2,477→1,281 (48.3%), weighted mean q .40788→.40469. Praetor alone 783→559, weighted mean .43071→.43004. This improves the uniform-per-face approach but remains worse than simple centroid alternative's 588 narrow faces across the roster. The 14 relaxed components are genuine quality-vs-topology tradeoffs, not omitted. No new assets written.

Run audit-conforming-double-quality-floor.mjs with same checkout/QA_MODEL arguments. Detailed conforming-double-quality-floor-roster-results.json.

### Predicted offline geometry buffer savings

audit-topology-buffer-budget.mjs reads actual original Standard and current Ultra GLB accessor counts, then calculates predicted tightly packed vertex/index bytes for the two proven conforming in-memory variants, keeping the same original attribute component sets and index-width policy. Actual current Ultra: 292,691 vertices, 288,880 triangles, 10,822,304 accessor bytes (11,014,632 total GLB file bytes). Predicted face-dual: 283,094 vertices, 10,526,840 accessor bytes (2.7% less). Predicted centroid: 252,165 vertices, 9,569,992 accessor bytes (11.6% less). All 212 primitive slots and Uint16 index width retained; overhead ≤2,493 bytes alignment plus unchanged JSON hierarchy. No actual exported asset bytes/device GPU benchmark. Source actual Standard 179,945 vertices, 6,446,592 accessor bytes. Centroid offers lower vertex buffer budget along with fewer slivers, another future advantage, not a visual/detail gain. Detailed topology-buffer-budget-results.json.
