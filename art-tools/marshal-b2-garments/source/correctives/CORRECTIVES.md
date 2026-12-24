# V7 — approved B2 body, corrected deformation

This is **not a new shape/model**. It preserves the exact 42,342 body vertices, 84,680 triangles and all 53 skeleton names, hierarchy, bind/head/tail transforms. Source comparison passed exact equality, with 3,689 localized weight vertices modified. Standard glTF LBS only; no Blender-only modifiers, morph targets or runtime pose drivers.

- GLB SHA256: f7f9f00a0095661fef6dd010638202b48ef8449b1fa440bd09e874ab79b13cf5
- Blend SHA256: bf4eaac7f7d068970853e8dd366bbd562fba93924143bcc60afa89be57f23802
- Source provenance unchanged: official Blender Studio Human Base Meshes v1.4.1 CC0 (Dan Ulrich); see B2 source notes.
- Actual source weights differ zero from optimized normalized weights, max 4 influences, max sum error 1.19e-7.
- exact-corrective-weights.npz contains exact matching vertex positions, triangle indices, bone names and before/after source weights for garment reweighting.

## Approach and rejected routes

Evaluated actual poses with raw surface BVH nonadjacent triangle pairs, filtered topological shared vertices, and subtracted exact pre-existing bind pair IDs. B2 has 245 baseline source pairs, including toe/foot and head contacts. No change to baseline geometry, no masking or deleting faces to make numbers favorable. Preserve-volume/DQ and corrective smooth did not adequately solve crossing geometry and would not survive dynamically in glTF.

Widened and smoothed the two-bone LBS transition (nominal radius 0.12m elbow, 0.168m knee after sweep), operating only where combined neighboring bone contribution >90% and compact attenuation. Axilla near x±.19,y.025,z1.33m transfers up to 55% of local upper-arm weight equivalent from torso weights toward arm, with bounded.7 torso transfer and smooth compact falloff. Prune four, normalize changed vertices, preserve all unchanged vectors.

## Exact source candidate measured pose intersections

|Pose|B2 added BVH pairs|V7 added pairs|
|---|---:|---:|
|Bind|0|0|
|Relaxed 13° shoulders|95|1|
|Left raised|46|0|
|Right raised|49|1|
|Left elbow 60°|46|0|
|Left elbow 90°|108|0|
|Left elbow 120°|154|0|
|Right elbow 90°|114|1|
|Knee 45°|95|1|
|Knee 90°|143|1|
|Knee 115°|165|1|
|Bilateral crouch|116|0|
|Stride|34|0|
|Aggregate (not unique conflicts)|1165|6|

Raw triangle overlap is not contact depth or signed volume, and tiny triangle/tangent artifacts can influence exact counts. Still, reduction is large and representative held poses no longer create dozens of new folds. Local extreme compression and stretching remain, especially in deep knee/elbow flexion; left 120° min edge ratio .169, crouch .331, knee115 .170. Increased count of compressed edges at extreme flexion is a tradeoff; geometry no longer intersects in those regions but deep bends remain compressed. This is a **candidate for garment and runtime pose tests, not proof that every game animation is collision-safe**. The shoulder relaxed sweep without axilla weight correction found 23° or wider at 12° flex was free of additional crossings. Fitted garment clipping and hand/weapon clearances must be checked independently, not inferred from body metrics.

Full experimental scripts/logs and JSON retained, including rejected routes. No deployment/game edits.
