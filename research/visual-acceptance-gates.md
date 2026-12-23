# Iron Arena visual acceptance gates

Adopted after the 2026-12-23 visual-reference audit. Functional checks are necessary but cannot approve aesthetics. A geometry, shader-unit, resource-count, upload-counter or deployment-only success does **not** establish a rendered visual pass.

## Required evidence before calling a visually significant change done

| Gate | Evidence | Pass condition |
| --- | --- | --- |
| Source identity | Commit, complete runtime SHA256 manifest, same bytes in screenshots and preview archive | Frozen source reviewed; no unsupported post-review runtime changes |
| Load and material integrity | Actual WebGL browser, cold and settled frames, movement immediately after startup, GPU sample of each changed texture family | No relevant draw/compile/upload errors; actual changing texels, not just CPU image dimensions or a "ready" flag |
| Geometry and materials | Matched actual runtime captures, 390×844 portrait and 844×390 landscape; default and detail zoom; front/side/back as relevant | Visible parts meet the approved shape/material intent; no floating pieces, stretched surface maps, or critical intersections; preserving movement disc and camera visibility |
| Lighting and style | Moonlit and measured daylight, Original and Cel where affected | Readable player/targets; light and shadows remain coherent; correct active post route and normal/rough map behavior |
| Animated effects | Matched actual before/after sequence at identical simulation age, same zoom/style/lighting and authoritatively verified hit state; actual casts or hits, not screenshots of isolated shaders | Distinct anticipation/contact/decay, recognizable reference morphology, effect attached at intended pose, actor and target cues remain visible, timing/damage unaffected unless explicitly approved |
| Controls and state | Relevant input with actual render; cold roll, lock, zoom, orientation or saved layout as applicable | Correct visible outcome; no stuck input, camera drift, invisible controls or broken resource rules |
| Budget | Draw/triangle/pool and texture estimates; actual device frame-time distribution, load and thermal measurements when available | Compare like-for-like; performance claims require target hardware data, not software GPU FPS |
| Human art approval | Independent non-author reads original visual reference and compares actual render, records pass/partial/fail and critiques | Reject visual mismatches, do not raise polygon counts as a substitute; no "1:1" or AAA claim without direct supporting evidence |

Keep references private if the owner supplied them privately; publish only original game evidence and permitted sources. Compare the actual authoritatively timed behavior, not manually staged art masquerading as gameplay. When the approved concept uses a cinematic camera, provide a clearly labeled diagnostic composition in addition to normal gameplay. Do not silently change controls or zoom to flatter the screenshot.

## Handoff and remediation

1. Record baseline and observed failure in the public project changelog. Assign a candidate builder and a non-author reviewer.
2. Candidate builder addresses a measurable root cause or specific visual issue. Freeze runtime identity before review. Reviewer reproduces baseline and compares actual candidate pixels independently, including the most unflattering angles and phases.
3. If the review fails, preserve rejected screenshots and why. Iterate the candidate and repeat the same evidence, including changes that appeared to improve an unrelated numeric metric. A new candidate cannot inherit a visual pass for a modified output without a regression check.
4. Run retained gameplay/functional regressions on exact final source, then independently repeat integrated WebGL and representative visual captures. Keep a separate playtest from an existing release unless the owner approves replacing it.
5. Report qualified/partial results explicitly. Require an iPhone playtest before claiming physical touch, thermal, battery, 60/120 Hz or sustained frame-rate quality. A private comparison preview does not require replacing the production build.

## This audit's concrete lesson

The original rendering counted textures as loaded while the GPU rejected resized immutable storage; cinematic compilation fell back after a duplicate injected helper; five Cel panels had mismatched vertex buffers. All were compatible with prior green functional checks. The revised gate would have caught these failures before the earlier test build was presented as visually ready. The final audit records four corrected runtime faults, qualified scene improvement, three core effect improvements, one readability pass and two still-partial visual elements. See [audit evidence](visual-reference-audit-002.md).
