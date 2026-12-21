# Praetor Blender motion lab

This isolated lab compares the live Praetor resting silhouette against a Blender-authored, jointed reconstruction under the same inspection camera and lighting. Only the new rig plays the 1.2-second two-handed maul clip; the current model is a fixed visual reference, not an animation comparison. The live game is unchanged.

## Pipeline choice

- Author individual armor plates, joints, decorative fasteners and linkages in Blender. Keep editability in the source scene. Batch pieces sharing a moving node and material for the browser.
- Build one grounded, whole-body attack before scaling to the rest of the roster. Play, pause and scrub near impact; rotate the camera to check foot contact, weapon grip and armor clearance.
- Export to GLB for the existing Three.js renderer. The prototype uses rigid articulated pieces and analytic limb positioning, not a skinned character. There is no runtime Blender dependency.
- [GameRig](https://github.com/Arminando/GameRig) is a candidate for a future skinned humanoid; [the Blender procedural animation workflow](https://github.com/remi-kailli/blender-procedural-animation-skill) informed the pose/contact audit. Image-to-3D tools, Blender MCP and Camera Shakify were not installed or tested for this prototype.

A browser inspection and Blender pose audits are useful gates, not substitutes for iPhone Safari profiling, runtime combat collision, locomotion retargeting or broader animation validation.

## Test results

- 12,444 triangles, 68 render primitives, one 1.2-second clip with 23 animated channels. The rebuilt GLB is approximately 824 KiB.
- The initial file failed the maul-versus-body check. The revised path cleared the helmet, chest and pelvis at all 71 authored and half-frame samples. The planted foot stayed fixed and the hands remained seated on the grip at the authored samples. These tests do not cover every arm-to-armor surface contact or between-sample pose.
- Verified Chrome playback, the resting-reference toggle and scrubbing to 0.73 seconds, plus the rendered impact pose at 390×844 CSS pixels. Physical iPhone WebGL performance and touch latency are not yet measured.
- The [reproducible Blender and viewer sources](../art-tools/praetor-lab/) are separate from the shipping game. No new runtime dependency or main-branch gameplay change.
