# Iron Arena — Ironroot March / animation handoff (2026-12-25)

Version remains **0.0.2**. Issue #1 is **in progress**, not completed. Issues #2–#7 remain queued. Do not collapse the experimental labs into a general release.

## Current deployed scope

Owner selected Ironroot March as the live target; the owner-private live deployment succeeded. Its source commit in the deployment repository (not necessarily the GitHub commit) is `13be6cb468b4db1e879e8583d7c5c9dfe8fb6f3b`, replacing site source `6b9caa8ef9f1331def2c7b5060f7967278275a1d`. Match the actual game file SHA-256 `5745e16773c2bb6856ff6058941814a49804798c4d94792004c5788470d2c6db` and unchanged map SHA-256 `94b8839fd5f62fb2fe099fad8f8330e4bc3c5279c87f7933c0ac6f5fd62f2568`. The original map, existing moves/effects and combat movement physics are preserved.

- Default launch opens **Free Floor** with the qualified single C559 Marshal, measured source graph, analog walking/jogging, qualified run/sprint, exact release/restart branches, natural acceleration/braking and scoped forward unarmed roll. Existing top speeds and 125% standard, hold Dodge to sprint / tap to roll, sprint wind remain.
- Combat retains original movement physics and move set; the C559 fallback visual can differ from the older V12 model. Other contexts use explicit original/legacy presentation. Qualified source coverage is not universal: no arbitrary transition/turn/restart promise.
- `?legacy=1` opens the classic build from the same entry, with original model/physics. Both original asset variants remain. Mobile source launch uses temporary lower graphics and bypasses optional post-processing, without persisting the temporary visual choices. Only one rig is active.
- Rejected direct turning, generalized braking experiment, experimental grip layer, native dual-rig renderer and newly authored equipped cloak are **disabled**. No public site audience change was part of this deployment. The first private native checkpoint crashed on the owner's iPhone; memory pressure is a measured plausible cause, not a confirmed OS diagnosis. Physical iPhone rendering and frame pacing still need verification.

## Reproduction and audit sequence

From the Git repository root, use the current `dist/` as a static site. Serve over HTTPS in deployment; localhost is a secure context for local SHA-256 checks. For example:

```sh
python3 -m http.server 8080 --directory dist
node --check dist/game.js
sha256sum dist/game.js dist/ironroot-arena.js
cd dist
node --input-type=module -e "import {runAudit} from './audit-core.js'; console.log(runAudit());"
```

Open `http://localhost:8080/`. Compare to `http://localhost:8080/?legacy=1`. Keep browser/cache/device limitations distinct from static integrity and deterministic Node tests. Test one player, the exact mounted relics, source selection, Free Floor→combat→Free Floor reset, input/lock/roll/interrupt behavior, map intersections, render fallback, mobile startup and context loss. On the source path, record the actual active animation status: if it falls back, do not count it as source qualification.

**Runtime modules:** `dist/game.js`, `dist/candidate-movement.mjs`, `dist/candidate-motion.js`, `dist/candidate-marshal-player.js`, `dist/candidate-source.mjs`, `dist/candidate-phase-graph.mjs`, `dist/candidate-analog-source.mjs`, `dist/candidate-contact-phase-lower.js`, `dist/candidate-lower-release-source.mjs`, `dist/candidate-lower-restart-source.mjs`, `dist/marshal-roll-cloth-floor-extrema.js`, `dist/candidate-reference/model-loader.mjs`, `dist/candidate-reference/sampler.mjs`. The measured-turn-owner and relic-grip layer imports are retained but their modes remain disabled.

**Pinned data:** `dist/candidate-contact-graph-v2.json`, `dist/candidate-lower-bank-v2.json`, `dist/candidate-lower-release-bank-v1.json`, `dist/candidate-lower-restart-bank-v1.json`, `dist/natural-brake-curve143.json`, `dist/natural-accel-curve-lower-optical-walk.json`, `dist/candidate-reference/assets/manifest.json` and eight C559 chunks. Reassemble the blocks in manifest order, check byte size and every part digest, then verify whole-model digest before use. C559: 58,847,764 bytes, SHA-256 `c5593512342172d732c1ac76fd5ac458db3b00ed33fce502965b802b068329f9`, 53 bones, 63 skinned primitives, 46 textures. All datasets are verified against pinned hashes before runtime use. See the accompanying asset checksum file. Do not bypass validation to make an audit pass.

Reported verification for the live merge: **4 actual startup paths**, **720** root and **1,440** independent legacy/combat ticks matched original physics; original audit **7/7**; **113** reachable modules had no missing import. Phase H earlier passed **12,860** exact fixed-tick checks. These are scoped CPU/software tests, not a blanket physical-device result. Use existing deterministic audits in the repository and the exact live startup/asset contract; adapt older research harnesses' workspace-relative paths to these checked-in modules rather than assuming all original lab inputs are public.

## Experimental work / open acceptance gates

| Area | Actual status |
|---|---|
| Equipped carry | Five isolated source-based run/sprint carry tests qualified across 620 actual native/interpolated samples each: Sunken Crown, Oathglass, Ashglass, Glass Choir, Cinder Orrery. No live equipped source admission. Remaining ten relics are not qualified for this carry path; do not extrapolate. Eclipse's paired props still crossed; Sable and Thunder hover transport failed. |
| Equipped roll / cloak | Owner chose new cloak movement while keeping original mounts and art. Four formerly problematic Sunken keyframes cleared; full first-heading common-shear check cleared 35 of 37 previously colliding samples across 79 native/mid samples. Subsequent critical f19/f19.5 variants cleared 1,835/252 prop intersections; material strain, thickness, seam and continuous contact still need qualification. A tighter midsurface XPBD candidate reduced stretch but independent audit found significant new self crossings, so reject it. Original visible mount stays fixed; no live cloth update. |
| Direct turn | Physically scoped approaches failed actual appearance; other source references had incompatible timing/seams or geometry. Disabled. |
| General braking (J) | Experimental geometry and exact stepping improved across documented scope, but real CPU budget failed; do not remove the CPU guard or activate it. Preserve existing pre-baked H branches. |
| Native hands / texture memory | Native 115-bone candidate is held out of live. Exact texture-sharing experiment verifies identical old 43 embedded images and 46 old texture records, with only four new image maps. Mock bitmap boundary decoded original 43 + baseline native 47 vs shared native 4. All 50 textures and 64 meshes matched native load, with 40 active matching renderer cache keys and correct owned-image cleanup. Approximate avoided GPU duplicate allocation 291 MiB (computed, actual device not measured). Do not enable automatically. |

Prioritize actual iPhone safety and continuous source behavior, then equipped cloak in an isolated branch. Use real deformed mesh/BVH contacts, seam/attachment and shell thickness, strain, floor and temporal continuity at native and midpoints, not only isolated zero-collision poses. Preserve all original artwork, physical mount placement, prop visibility and gameplay. Test actual full frame sequence and visual comparison before any qualification. No fabricated captures, arbitrarily forced wrist bends, prop hiding or source-asset substitution. Never close issue #1 solely on static or sampled success.

## Rights boundary

The distribution should contain the owner-authorized game artifacts and derived target-specific runtime files, original authored source code, public-safe audit summaries and source attribution. No raw motion capture sets, proprietary source rigs, unlicensed or redistribution-uncertain scans/models, user-supplied reference media, private site/Library links, credentials or workspace paths in a public repository. For any additional third-party resource, review the actual file's licensing and retain required notices. See `SOURCE-NOTICES.md`.

## Experimental branch

The separate `lab/animation-overhaul-codex` branch is intended for held-out experiment review, not deployment. Its portable native candidate and research audits must remain disabled until actual device, complete equipped-motion, and visual gates pass. See that branch's research notes for exact reproduction and limitations.
