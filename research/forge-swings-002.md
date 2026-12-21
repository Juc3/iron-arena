# Foundry swing animation and rigid-grip pass

This is a fictional game animation implementation. The goal was silhouette, purposeful mechanical weight, and contact continuity from the isometric gameplay camera, not a recreation of any studio's attacks or a guide to real-world weapon technique.

## Research to design

| Primary source | Design choice in this game |
| --- | --- |
| [Demon's Souls production account, by a performer on the game](https://blog.playstation.com/?p=347561) and [Muriel Cartwright's GDC animation bootcamp](https://www.gdcvault.com/play/1020575/Animation-Bootcamp-Fluid-and-Powerful) | Give anticipation and recovery their own visual silhouettes; do not choose weight just by slowing every pose equally. Keep the active read quick enough to accept mobile input between attacks. |
| [Ubisoft's GDC Procedural Pose Animation session](https://gdcvault.com/play/1022984/IK-Rig-Procedural-Pose) and [Unity Two Bone IK](https://docs.unity3d.com/Packages/com.unity.animation.rigging@1.2/manual/constraints/TwoBoneIKConstraint.html) | Use a few authored poses and runtime curves rather than looping ten fixed clips or inferring limb animation from object inertia. Position each rigid prop in one space, solve the arms against grip anchors, and keep both palm and sleeve frames constrained. |
| [Epic Animation Notifies](https://dev.epicgames.com/documentation/en-us/unreal-engine/animation-notifies-in-unreal-engine) and [Epic Montage variant documentation](https://dev.epicgames.com/documentation/en-us/unreal-engine/animation-montage-overview?application_version=4.27) | Keep the game timeline authoritative. Think of authored contact marks like events, not per-camera queries. The visible contact landmark may move within its allowed hit window, never ahead of it or into recovery. Variants do not multiply hits or change cost, reach, or cooldown. No runtime or engine migration. |
| [Bungie's GDC first-person animation session](https://gdcvault.com/play/1022297/The-Art-of-First-Person) and [Ska's Salt and Sanctuary animation production notes](https://blog.playstation.com/?p=188971) | Authoring should preserve one logical motion and present it legibly for each camera. The archived viewmodel uses the same timing with reduced translation and a separately constrained screen presentation; it does not add a view switch to active isometric gameplay. |

## Implementation

The three profiles per weapon change anticipation, active strike trajectory, and settling independently. Recoil is a single bounded response curve, not general ragdoll motion or random animation noise. Profile choice advances only on an accepted attack, and the Armory previews are independent of live combat state. Weapon-specific motion can be read even without particles.

| Prop | Original paths | Read from gameplay camera |
| --- | --- | --- |
| Rivet Edge | Draw Across, High Return, Foundry Hook | A lateral arc that leads through the gauntlet and settles across the chassis rather than swinging vertically like Anvil. |
| Anvil Driver | Die Drop, Rebound Stroke, Shoulder Press | A more deliberate elevated load and longer settling, with the return differentiated by inertia instead of a uniform speed multiplier. Two palms share the same rigid tool. |
| Survey Pike | Gauge Stroke, Long Measure, Short Reset | Mostly line-oriented extension and retraction; apparent motion should read at the tip rather than as another sideways sweep. |
| Twin Weavers | Offset Shuttle, Mirror Shuttle, Open Lattice | Different hand leads for the first two variants; a coordinated wider third silhouette. A paired animation is still one authorized game contact. |
| Aegis Plate | Gate Shove, Catch and Return, High Gate | A broad upright silhouette with slight compression and rebound; stable rear anchor, not a sword sweep played on a shield. |

We changed Anvil's model from a continuous thick wrap to two grip sleeves around a recessed service waist. It preserves the original grip anchors and creates visible clearance where the right articulated cuff crosses the prop's midsection. It also reads as a deliberate mechanism at the Armory's orbit angles.

## Audit and remaining device check

- `node audit-forge-swings.mjs`: 26,028 pure curve samples. Five families with three distinct paths each; test phase-edge continuity and zero edge velocity, paired lead stagger, camera offsets, and alignment to the original fixed contact window.
- `node audit-forge-grips.mjs`: drives the actual GLB arms and props at fixed 60 Hz and checks wrist position and axis against each model mount, including paired and supported grips and animated Armory staging. It covers archived first-person pose binding, not live iPhone support for a first-person view.
- `node audit-combat-pose.mjs`: real mesh/body/paired-prop sampling and camera-plane bounds, not an AABB-only collision claim.
- Separately stress-sampled the Anvil recess in 450 poses: all three variants, active progress 54–90%, standing and walking, and neutral or full positive/negative presentation-weight and reaction envelopes. No sampled hard-surface penetration after the waist redesign; intended hand contact was excluded. This does not prove continuous clearance for all poses or a phone's frame pacing.
- Playtest the five silhouettes in portrait and landscape, with an orbited camera opposite the entry angle. Compare start/impact/recovery readability under cel shading and screen weather. The isometric build continues to need hands-on Safari testing on a physical iPhone. 
