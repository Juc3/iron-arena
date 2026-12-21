# Praetor Vane: dark arena separation and comic-outline options

## Midnight character separation candidate

Stunlock's [V Rising 1.0 patch notes](https://blog.stunlock.com/v-rising-1-0-patch-notes/) document a unit rim light to improve legibility, separately from environment lighting. That is a design precedent, not evidence of their implementation. Iron Arena borrows only the idea: a bounded, directional cool lift on view-facing bevels of Praetor Vane under Foundry Midnight. It does not brighten the floor or surrounding lamps, affect any enemy, or draw a new outline. The branch leaves the comic style's dark contours intact, ignores emissive cue materials, and is disabled outside Midnight and in model inspection. No additional geometry, shadow maps, render targets, or draw calls. One shader variant for the affected hero materials, using a reused uniform to enable/disable.

Validation: `node audit-midnight-readability.mjs` passed against the real six GLBs. It checks seven eligible opaque hero materials, unaffected enemies/background/shared/emissive/transparent materials, shader hook order, prototype fallbacks, and unchanged material versions/scene geometry on switch. `node integration-audit.mjs` passed startup, Debug flows, lock, directional rolls and combat through the mocked renderer. Physical iPhone performance and this candidate's measured visual benefit remain unverified; the separate WebGL harness was not run due preview coordination.

## True exterior ink, separate from the rim

Visible exterior outlines require coverage outside the silhouette. The current normal-based comic shading cannot add that coverage; it can still support inside creases and surface marks.

| Approach | Source behavior | Iron Arena decision |
| --- | --- | --- |
| Projected backface extrusion | [Three r180 OutlineEffect](https://github.com/mrdoob/three.js/blob/r180/examples/jsm/effects/OutlineEffect.js) offsets clip-space backface positions along a projected object normal and re-renders the scene with swapped materials. | Use projected geometry rather than the scene wrapper: selective depth-tested emissive-free actor hulls in the ordinary world render. No casts or writes to depth; no transparent-cue or far tessellation doubling. |
| World-space solid outline | Author [Chris Nolet's Quick Outline](https://github.com/chrisnolet/QuickOutline) documents corner gaps in naive world-space extrusions and offers precompute for large meshes. It is a Unity reference, not something to install. | Precompute outline vertex directions, welding coincident position normals per rigid part but not across independently moving parts. Test seams on hard-edged armor; don't inflate all thin bolts. |
| Screen mask and edge detection | [Three r180 OutlinePass](https://github.com/mrdoob/three.js/blob/r180/examples/jsm/postprocessing/OutlinePass.js) allocates scene-depth, mask, downsample, edge, and blur targets and draws multiple passes. | Defer. It handles difficult silhouettes, but its whole-screen/scene overhead conflicts with the shipped iPhone budget absent device testing. |
| Crease lines | [Three EdgesGeometry](https://threejs.org/docs/pages/EdgesGeometry.html) uses an angular threshold on adjacent face normals. | Useful for selected cracks or panel lines, not complete view-dependent smooth silhouette coverage. |

Proposed cost/QA guard: start with a bounded number of selected outer body surfaces or rigid-joint batches; pressure-test draw calls and first dodge. Measure exterior ink across at least 320, 390 and 430 CSS px, three orbit angles, original vs ink style, and both daytime/Midnight. Use near-constant 1.5–2.25 CSS px as a starting range; preserve the original game's black-space clarity around interactive rings/hazards. Test real occlusion with the arena wall and check outline restoration in non-ink styles. Keep the optimized candidate only if the contact-sheet silhouettes measurably improve and the device frame budget is acceptable.
