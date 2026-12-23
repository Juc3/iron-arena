# Exact final release: bright-scene and Reduced Motion effects gate

This additional check used the frozen final 298-entry runtime manifest; every entry verified before the test. The final Storm/Halo/Shield/Waltz shader and effect module hashes match the independently approved P6 VFX candidate. These are actual gameplay canvas captures, not offline art renders.

## Visual verdict

- **Clear Noon Storm Sparks — pass for bright-scene legibility.** The low blue-violet branching sparks and directional wakes remain visible over the lighter stone and pale gold floor markings at early, middle and late phases. Contrast is slightly lower near decorative rings, but the effects remain distinct and the player/target/lock ring remain readable. [Actual night-to-final-noon comparison](visual-audit-evidence/release-noon-storm-comparison.jpg).
- **Clear Noon Cinder Halo — pass for bright-scene legibility.** The varied orange flame mantle and warm rim remain readable in brighter direct sunlight; the ring boundary and actors remain clear across the expansion.
- **Clear Noon Reduced Motion Cinder Halo — pass for quiet gameplay cue.** A QA-only browser preference emulation exercised the production reduced-motion branch. Flame tongues and moving plume/trace disappear, leaving a clear expanding double-ring cue at the same radius and damage timing. The character and lock ring remain visible; the cue must still expand to communicate gameplay reach. [Actual normal/reduced-motion comparison](visual-audit-evidence/release-noon-halo-comparison.jpg).

Nine actual active-state frames verified. All were the Clear Noon preset, 390×844 CSS viewport, DPR1, Max/Ultra, WebKitGTK software WebGL. Every frame had GL error 0 and active four-pass cinematic post. Spell ages and hit outcomes matched the established fixture.

| Effect | Actual phase ages (s) | Enemy HP in each phase |
|---|---|---|
| Storm Sparks | .150 / .433 / .783 | 73 / 73 / 73 |
| Cinder Halo | .200 / .417 / .767 | 67 / 67 / 67 |
| Cinder Halo (reduced) | .200 / .417 / .767 | 67 / 67 / 67 |

[Numeric evidence](visual-audit-evidence/release-noon-evidence.json).

## Lighting and scope limitations

The Clear Noon direct-light preset is genuinely active; these short captures use the procedural environment/probe, not measured day HDR. All six armor maps and all three floor maps were applied throughout. Architecture atlas maps were still hydrating during the normal Storm (2/9) and Halo (6/9) cases; all nine were applied during the reduced-motion case. The measured day HDR was waiting during normal casts and downloaded/decoded by the reduced-motion active frames, but had not yet completed the measured-day environment conversion. Consequently these frames show real brighter scene conditions, not a fully measured-day HDR cast. Separate runtime/architecture validation covers late texture readiness. The visual difference between night and noon also includes final scene/material refinements; it is not a controlled test isolating lighting alone.

Reduced Motion was simulated as a browser media preference, not a physical iPhone setting. No actual iPhone Safari speed, thermal behavior, 120Hz, or complete palette/reference parity is claimed.
