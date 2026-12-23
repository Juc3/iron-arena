# Running visual refinement — implementation and regression review

The owner rejected the previous full-forward cycle after the earlier long-stride pass. This follow-up changes character presentation, not game motion. Read [independent visual/reference research](run-cycle-visual-research-002.md) for measured open CMU motion and peer-reviewed running mechanics, prior visual diagnosis, metrics and constraints. No commercial running motion or downloaded mocap is embedded in the game.

## Changes

- During settled forward travel at high actual speed, `runStyle` is captured at liftoff from the existing ample-space / heading-urgency envelope and continuous run weight. The swing path blends away from the prior support-centered orbit toward a direct sagittal recovery; the radial conservative oriented boot separation envelope is still applied. This substantially reduces the old sideways waddle without changing locked strafe, reverse or corrective paths everywhere.
- Early recovery lift peaks sooner and rises higher. The airborne ankle moves toe-down during heel recovery, then toes-up before the next contact; the pitch still falls to zero with vertical clearance and the plant remains exact. Full run uses an additional .065m of bounded predictive contact lead and .100m of lift, without increasing the root movement or changing gait cadence. This reduces the deepest pelvis collapse. Higher lead .085, .105 and .125 candidates failed the already-established 30 Hz mixed-turn ankle increment gate by 2–3 mm; rejected, not reclassified as passes.
- Removed the cancellation between base animated shoulder motion and the grounded overlay at full pace; unlocked unconstrained arms show stronger reciprocal drive and flexion. Very modest extra torso drive and reduced landing crouch preserve the original balanced silhouette and exact mounted-grip solve. The user previously rejected excessive lean, so the stricter existing <6.25° balance check remains unchanged.

## Visual review

[Actual side poses](graphics-audit/run-cycle-side.webp) and [actual isometric poses](graphics-audit/run-cycle-iso.webp) show eight frames at 4 fixed ticks each, before and after, unarmed and with the actual Sunken Crown prop. Ground line is a diagnostic orientation ruler. Rendered offline from actual Three.js skeletal transforms and triangle meshes by the test-only [pose exporter](graphics-audit/run-cycle-export.mjs) and [software triangle projection](graphics-audit/run-cycle-raster.py), not generated substitute art. Reproduce from the checkout root:

```
node research/graphics-audit/run-cycle-export.mjs "$PWD"
python research/graphics-audit/run-cycle-raster.py
```

These outputs deliberately isolate silhouette geometry, so there is no claim of full WebGL lighting, real device frame timing, or exact triangle depth ordering. Local browser renderer was unavailable. The new pose reads as a weighty grounded mechanical jog (zero all-feet-airborne frames) rather than copying the aerial sprint phase of a human running capture. The current run speed and grounded-contact contract are intentionally retained. Physical iPhone review remains required.

## Tests

The frozen `dist/foot-gait.js` SHA-256 is `c625286eccf5f455026d769a5ccf5ce7f2b9b591c4defca3c91b6b3b66e76519`. [Run-cycle audit](../audit-run-cycle-visual.mjs) compares this exact source with the [test-only previous scheduler snapshot](graphics-audit/run-review-baseline.js) (only its motion module import path is adjusted). It tests the actual Standard and Ultra arm/heel/pelvis/stance metrics with 360 settled ticks per version and tier, identical root positions, heading and reserve, and the original no-flight behavior. It then runs 240 actual mounted Standard poses using all 15 current published relics, with before/after matched ticks and conservative component-level vertex containment; all flags are zero, maximum grip station error 2.41e-15 m and minimum axis dot .9999999999999998. This sampled test is not continuous geometric collision proof. Original `audit-grounded-stride`, `audit-long-stride-independent`, `audit-analog-gait-independent`, `audit-praetor-balance` and `audit-gait-performance` gates pass without changes to their thresholds; the latter samples 32,400 realized live handoff poses with zero boot-volume overlap. Existing extra `audit-ready-gait-art` also passed. No runtime assets apart from `foot-gait.js` are changed by this follow-up. `npm test` additionally invokes the new visual/mounted cycle audit.
