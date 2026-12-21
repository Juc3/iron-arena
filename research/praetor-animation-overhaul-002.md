# Iron Arena 0.0.2: motion overhaul test

The approved Praetor lab informed this separate isometric build. The player and enemy rig changes work on the existing articulated meshes. The literal Blender model and baked maul clip are loaded **only** for the opt-in Die Drop comparison. There is no Blender or new animation engine at runtime.

- **Player attack:** 15 authored performance tracks (three per weapon) give each move different load, contact, carry-through and settle poses. The torso carries the prop and the world-space grip solver seats both hands after that adjustment. Hip weight transfers use the planted leg solve.
- **Player movement:** walkers distinguish forward, reverse and lateral weight shifts; soles stay fixed in the contact phase. Idle gestures move the chassis over planted feet. Dodge animations respond to direction and use a catch and settle without changing distance, invulnerability, buffers or recovery.
- **Enemies:** all ten attacks have individually shaped anticipations and overshoots, five role-specific patrols, grounded stance headings and distance-driven tread motion. Existing warning footprints and hit windows remain authoritative.
- **Comparison:** use `?motionLab=1`, Debug → Combat → Compare Die Drop animation. Both options use an identical staged position, time scale, camera and target under the Original art style. No damage is simulated. The fixed live contact window places the exported ~0.733 s impact at the live contact midpoint (~0.698 s); it does not drive a hit event.

## How to repeat

Run `npm test` for the runtime audits. The baked comparison asset is a generated file. To regenerate for the optional comparison, use the [Praetor Motion Lab source](https://github.com/Juc3/iron-arena/tree/lab/praetor-motion/art-tools/praetor-lab) rebuild instructions, copy the generated `praetor.glb` to `dist/motion-lab/die-drop-motion-ab.glb`, and run `node audit-motion-comparison.mjs`. The hosted test has this file already. The rest of the game does not request it.

This is a separate test of the isometric build, not a change to the live arena or its version. Phone-size Chrome and generated asset checks do not prove physical iPhone GPU performance. A particular move can still expose an unsampled armor intersection.
