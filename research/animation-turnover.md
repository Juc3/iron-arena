# Bounded inertial transfer for raised attack feet (R8 isolated)

## Evidence
The Coalition's [SIGGRAPH 2017 High Performance Animation in Gears of War 4](https://history.siggraph.org/wp-content/uploads/2022/09/2017-Talks-Bollo_High-Performance-Animation-in-Gears-of-War-4.pdf) discusses matching pose and velocity at transitions while preventing overshoot. Iron Arena's existing R4 cut-aware handoff matched world position but cubic easing started at zero derivative, sometimes immediately lifting a boot that was previously descending. This experiment adapts the principle to a bounded vertical-only IK target correction; no copied game animation or new engine dependency.

## Implementation
Remember previous authored raised foot's actual rendered vertical velocity (elapsed render dt accumulated across duplicate fixed-step draws), sampled only from the same authored motion. On release, carry it with a decaying cubic-tangent offset `v * duration * u * (1-u)^3`. The correction has no residual at the actual gait handoff, is capped +36 mm and down to 82% of current lift to prevent prematurely grounding a translating foot. The stationary support foot, horizontal clearance arc, attack timing, combos and roll epochs are untouched. New authored actions reset observed velocity; if an unconfirmed combo interrupts an existing raised boot, its old release state is captured before the reset. Actual confirmed links already finish the visual return at their legal gate.

## Tests
- 528 exact rendered-clock elevated foot interruptions over all 15 moves, 8 windup and 8 recovery phase probes at 30/60/120 Hz:
  - mean instantaneous vertical velocity jump 0.931→0.329 m/s (65% reduction), RMS 1.079→0.448 m/s.
  - initial vertical direction reversals 288→10 (nontrivial input velocity >0.1m/s).
  - maximum initial 3D foot displacement 3.68→4.83 cm (<6.5 cm gate); maximum lift 16.91→17.04 cm, zero stationary support slide.
- 783 separate fixed-simulation/render-clock observations at 100/115/125% tempo and 30/60/120 Hz: derivative mean 1.106→.382 m/s, RMS 1.316→.532; immediate sign reversals 431→11, maximum jump 3.74→4.99 cm. This measures the first canceled pose, not a physics simulation.
- Inherited gait 135 cancellation and epoch tests, 45 fallback and actual-confirmed links, 1,642 Standard/Ultra strike poses and ~13.13m boot vertices, 32,400 moving handoff anchors and boot clearance all pass. Legacy selected cancellation max initial vertical loss increases from 3.9 mm to 19.9 mm because the foot continues its actual velocity rather than freezes; initial position jump remains 4.35 cm and settle time unchanged.
- Final Standard 240 actual dynamic prop/mesh containment and hand grip checks, maximum grip 7.04e-16m; peak joint quaternion delta 88.11/87.63/75.63°.
- No new draw batches, external dependencies, or user gameplay speed changes. Not physical iPhone validation.
