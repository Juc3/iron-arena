# 0.0.2 visual weapon contact

The reel check uses the production Three.js rig and each equipped prop at its real hit-window midpoint. Treat the motion immediately before contact as the visual approach vector, then compare it to the signed outward face or edge selected for that move. This is a pose check, not new collision or combat logic.

- Anvil Driver: rotated the stepped head and animated dies into the actual hammer swing plane. Neither hand sleeve rotated or moved with the art. The visible flat dies now lead Drop, Ram, and Lift; the real mesh audit verifies outward-facing cap vertices.
- Rivet Edge: added an inset return bevel, indexed the edge for Draw Sweep and Vertical Cleave, and tapered the pommel below the lower knuckle. Rising Return retains the original lean and leads with the opposite bevel.
- Survey Pike: made Gauge Thrust and Counter Check use the pointed head; Wide Rake uses its side fin. Two fixed grip stations remain on the shaft.
- Twin Weavers: each hand has a separate edge index, including the second live window of Double Sweep. The mirror renders the corresponding edge on the paired blade, and the pommels taper away from the cuff.
- Aegis Plate: Gate Shove drives the broad face; Rim Swipe and Bulwark Drop retain their leading rim. The forearm mount is unchanged.

Based on the [approved Praetor Blender lab](https://github.com/Juc3/iron-arena/tree/lab/praetor-motion/art-tools/praetor-lab) practice of spotting the key contact pose and checking the supporting hands. The [procedural animation project](https://github.com/remi-kailli/blender-procedural-animation-skill) was a reference for pose/contact QA. The runtime uses local Three.js quaternion composition before the existing IK solve. No Blender add-on, image-to-mesh code, or new package is required.

Run `node audit-prop-contact-art.mjs` and `node audit-combat-pose.mjs`. These are sampled render-rig checks, not guarantee of every possible interpolated angle or physical iPhone motion.
