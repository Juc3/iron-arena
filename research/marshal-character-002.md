# The Eighth Century Marshal — character lab

Status: concept approved, 3D production underway (2026-12-23). The current public game and version 0.0.2 remain unchanged.

## Design target

A 800-year-old ghoul knight, war general, historian and magic adept. Original concept: grey gaunt living-dead face, silver swept-back hair, blackened articulated plate with engraved gold/bronze edging, faded oxblood sash, dark split cape, weathered campaign heraldry and chained historian's grimoire. No robotic geometry or generic fantasy blockout. The hero should remain readable at isometric camera scale; every physical object should logically attach to the body.

## Production and gates

- Separate sculpting for head, body armor and regalia; merge in Blender; preserve editable source and export an actual glTF/GLB.
- Review silhouette and proportions in front/rear/hero/isometric and face detail against approved concept. Inspect geometry, material response, and intersections. Iteratively reject weak renders rather than relying on triangle counts.
- Three.js r180 preview with touch orbit and reference comparison. Current game animation/collision/weapon grips need independent retarget validation before gameplay replacement.
- New isolated lab only; no merge into existing active game without review.
