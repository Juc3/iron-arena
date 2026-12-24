# Marshal V8 — modular plate armor
Owner-approved B2 scan silhouette, V7 corrected weights and clothing remain the canonical foundation. This is a private character review, not a gameplay release.

## Reference-led art
- Original Marshal concept: broad but proportionate layered pauldrons, dark oxidized steel, aged bronze edges and scroll ornament, red cloth, tapering torso, overlapping pointed lower plates, grounded fitted boots and slim articulated gauntlets.
- Do not sculpt the plates as smooth puffed volumes or place generic cylinders above skin. Shape the visible forms from the approved clothing and skeletal axes; preserve underlying B2 body and reversible visibility.
- Distinct removable modules: torso/gorget, shoulders, arms, lower harness, gauntlets. Retain tunic, trousers, boots, belt and mantle controls where possible; no floats, fake 2D edge effects, or exposed missing anatomy.
- Museum visual references (original game interpretation, not reuse of assets):
  - [Met — Breastplate](https://www.metmuseum.org/art/collection/search/24796): formed torso ridge and turned edges.
  - [Met — Breastplate with Tassets](https://www.metmuseum.org/art/collection/search/35917): coherent layered waist/thigh silhouette.
  - [Royal Armouries — Half Armour](https://royalarmouries.org/collection/object/object-8579): visually distinctive shoulder/arm joint sections.
  - [Royal Armouries — Armour for field and tilt](https://royalarmouries.org/collection/object/object-36658): articulated gauntlet silhouette.
  - [Royal Armouries — Tilt Armour](https://royalarmouries.org/collection/object/object-7246): visually separate thigh, knee and shin plates.

## Acceptance gates
1. Original B2 neutral body vertex cloud, topology and 53-joint hierarchy/rest/inverse-bind matrices remain exact to V7. No replacement of the live game.
2. Plate surfaces physically separate, fitted over cloth, no self-floating decoration, coherent visual hierarchy. Inspect real Blender GLB reimport and real WebGL 3/4, front, back, profile at original gameplay and studio scales. Compare against concept, honestly report visual limits.
3. Sample neutral, relaxed, guard, elbow, arm raise, crouch, stride. Measure visible exposed clothing/body intrusions and classify intended seam overlap separately. Extreme joints are diagnostic, not blanket motion clearance. Underlayers must restore safely when any armor toggled off.
4. Verify exported skin integrity, nonzero motion on relevant modules, exact neutral reset; all independent layer controls, baseline comparison, phone portrait/landscape WebGL entry point and reloading.
5. Preserve source .blend (packed textures), exact GLB, tests and audit in separate GitHub branch. Update main README/changelog only after verified results. No physical iPhone, 120Hz, combat or exact 1:1 concept claims without evidence.

Current scope: armor, not final aged face/hair or weapons.
