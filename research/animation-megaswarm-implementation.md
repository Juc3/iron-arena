# Animation mega-swarm implementation ledger (0.0.2 lab)

This is an original fictional robot animation project. No outside model, character animation, proprietary motion library or engine migration has been imported. The browser remains the existing bundled Three.js r180 with Blender-authored rigid articulated meshes. Research sources and rejected renderer/rig alternatives are in [the research ledger](animation-megaswarm.md). Independent audit utilities are in [animation-audits](animation-audits/).

## Milestone 1 — independently verified

- Six Rivet/Aegis non-gripping arm performances with distinct anticipation, impact reaction, follow and settle. Actual Standard free-hand paths differ by 8.7–13.3 cm RMS versus the previous source, measured over all phases, with exact phase/link endpoints.
- Fifteen independently staggered torso/head/pelvis/center timing tracks, bounded hip compression and contact anchors retained.
- Per-action non-contact curved weapon preparation/recovery, separate charged/link timing; active requested pose digest identical across 10,164 samples. Confirmed-hit eligible combo seam reduced from 69.09 mm/7.09° to effectively zero, with whiffs still requiring complete normal recovery.
- Mid-lift attack cancellation first-frame snap reduced from 28.44 cm to .846 cm at 60 Hz, planted support and roll/reset epochs preserved.
- Exact local commit 0e0db75146fc537d69143351bc4c3326ebe5c2bf; all standard npm tests and new audit tests passed. Independent public branch checkpoint 7b6af28b6b76ec56260c8e57185100ba0b6f55af.

## Milestone 2 — deeper physical expression and contact refinement

### Grounding and Three.js budget
- Acceleration-aware swing endpoint/deadline scheduling substantially reduces unreachable world anchors during reversals and circles. Baseline rapid reversal max IK error 25.2 cm; new measured 2.39 mm in early stress and effectively zero across the later 7,200-frame path set; actual 30 Hz, 100/115/125 tempo handoffs across all 15 actions preserve exact planted targets.
- Airborne boot path detours around the planted boot using conservative oriented actual geometry bounds. 4,320 direction overlap checks: prior 1,160 conservative OBB overlaps; new 0. Additional 1,642 attack poses and 5,400 live handoff moments: zero conservative OBB overlaps, minimum live separation 7.18 mm. The sharpest extreme airborne re-step can still move .279 m/frame at 60 Hz; stronger slowing worsened reach and was rejected. This is clearance evidence, not a human perception guarantee.
- World-matrix optimization follows Three.js r180 ancestor update semantics. Over 120 matched full-pose frames, hierarchy update calls 38,880→20,400; every final Standard/Ultra mesh matrix element equal after the normal renderer-style world update. Node loop timing repeated 30–48% improvement; not physical iPhone FPS.

### Movement expression, action variation and spells
- Stronger bounded preparation/recovery upper-body performance (up to 11.36° visual pelvis rotation, actual chest pitch peak 5.44→10.11°, bank 3.44→6.41° in audited sample). Pelvis rotation happens before foot IK, included once in prop-frame compensation; exact world grip/feet remain constrained. The active hit pose is not altered by these body accents.
- Three stable cyclic non-contact visual variants per accepted action, applied to original 15 base actions, 15 confirmed links and five charges, for 105 presentation combinations. No per-frame randomization; the per-action selector advances only on a successful actual attack start, not a rejected input, and resets with the arena. Repeated actual entry sequence 0,1,2,0 verified. Active contact path, damage, reserve, charge qualification and hit clocks unchanged. These are variations of existing actions, not 105 wholly new attack techniques.
- Three distinct original body cast performances: Arc projection, Flux diagnostic, Shell compression. Full-body chassis/head/free-arm/held-prop emphasis; parked non-gripping arm, actual planted foot and exact supporting hand constraints. Distinct protocol visuals, cost/commit/effects and cancel state unchanged. Cast controller yields residual after interrupted cast, skips during attack/roll/staged/death and Reduce Motion. Matched Chromium camera sheets visually reviewed; separate actual Standard and Ultra mesh tests.

### Narrow elbow-pole/clearance correction
Prior actual rig investigation reproduced rapid projected-pole sign flips even when wrist contact error was zero. The original public **dense** mesh audit additionally failed Rivet Cleave at active progress .55 (base-metal enters right cuff): a preexisting visual defect, not a new gait/stance failure.

Blanket palm-gain reduction, hemisphere constraint and broad unvalidated detours were rejected when actual transformed mesh clearance failed. Search screened 270 action-specific analytic pole curves, then both ordinary and denser mesh poses. Four selected active-only paths retain the original grip target/active prop path and preserve pose seams. A bounded 12 mm Rivet Cleave palm-back standoff pulse avoids the preexisting cuff collision at the tested active positions while retaining exact grip station and working-face orientation. Weaver Shear's candidate failed additional dense cuff samples; left unchanged.

Matched stationary actual Standard rig data (max adjacent-frame joint quaternion angle, radians):

| Action | 30 Hz before→after | 60 Hz before→after | 90 Hz before→after | 120 Hz before→after |
| --- | --- | --- | --- | --- |
| Rivet Sweep | 1.69→1.52 | 1.747→0.826 | 1.11→.58 | 1.30→.44 |
| Rivet Cleave | 2.74→1.92 | 2.278→1.277 | 2.11→.98 | 2.04→.78 |
| Weaver Cross | 2.15→1.53 | 1.461→.871 | 1.64→.90 | 1.43→.74 |
| Weaver Double | 1.51→1.25 | .895→.664 | .82→.50 | .70→.39 |

These are not claims of perfectly smooth motion. The active Cleave tip still moves ~.739 m in its fastest 60 Hz interval (original visual speed largely retained), and some 30 Hz joins are larger than before even though peak joint angles improve. A separate multi-cadence pre-contact path alternative is under independent review. Survey Thrust and Counter Check's recovery speed increased versus public after the first non-contact path refinement; the next transition-focused iteration is explicitly working to reduce that snap while preserving contact and gate timing.

### Reproducibility
- `npm test`: fixed rules, exact real GLB transforms, foot/hand constraints, motion/entrypoint regressions, cast and variant/pole gates.
- `node audit-pole-continuity.mjs`: actual Standard 30/60/90/120 Hz and Ultra 60 Hz selected amplitude/boundary/ankle checks.
- `IRON_POLE_MESH_STRESS=1 node audit-pole-mesh.mjs`, `IRON_VARIANT_MESH_STRESS=1 node audit-variant-mesh.mjs`: denser actual prop vertex containment, excluding only authored grasp contact by the same original probe convention. Sampled clearance is not a mathematically exhaustive swept-volume guarantee.
- `CAST_TIER=ultra node audit-forge-cast-art.mjs`: optional Ultra cast audit. `IRON_ROSTER_DETAIL=standard IRON_FORGE_MESH_STRESS=1 node audit-combat-pose.mjs`: expanded geometry audit.
- Render studio: `PLAYWRIGHT_ROOT=playwright BROWSER_BINARY=/path/to/chromium node audit-animation-render.mjs /path/to/baseline /path/to/output`. `IRON_PLAYBACK=1` emits ordered native-duration 30 Hz comparison PNGs, suitable for local ffmpeg packaging; matched Standard GLB, two camera angles, same lights. See `audit-gait-render.mjs` and `audit-cast-render.mjs` for dedicated visual fixtures. No physical iPhone performance or visual certainty inferred from desktop headless Chromium.

Independent fixed-step rendered-cadence check of the frozen round-2 working source: 945 actual Standard rig sequences (35 actions × three variants × 100/115/125 tempo × 30/60/120 render Hz), exact prior hit tick arrays and max grip below reported six-decimal resolution; highest planted ankle error .977 mm. Variant-zero mean across per-sequence maximum joint steps .903→.783 rad (13.3% lower), global max 2.853→2.331. All four selected pole actions improve worst joint steps across the combination grid. Some phase-crossing maxima increase (Sweep .750→1.183 rad, Cross .315→.539, Survey .129→.203), so the next iteration will evaluate transition envelopes and not call every sampled seam better.
