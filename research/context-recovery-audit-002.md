# Iron Arena — GPU Context Recovery Audit

An additional native WebKit WebGL2 robustness test used the official [WEBGL_lose_context extension](https://registry.khronos.org/webgl/extensions/WEBGL_lose_context/) to force destruction and recreation of the graphics context while the exact frozen release candidate was running in Maximum Detail. These were browser-generated loss/restoration events, not mocked DOM events. No release code was changed for the test.

**Existing recovery behavior that passed:**
- Before loss, all 19 material bindings, measured night HDR, and the four-pass cinematic renderer were ready.
- Losing the context while movement was held displayed an explicit graphics-paused message and Reload action. Held input and queued actions cleared. Further movement and dodge inputs were ignored, and authoritative game time, position and reserve did not change while paused.
- After the real context-restored event, the game recovered without replaying the held movement; only small residual movement deceleration occurred.
- All 19 map bindings returned with actual textured floor/character imagery, measured night HDR and four-pass cinematic post. A new roll consumed 25 reserve normally. Switching cinematic off and back on produced visible gameplay again.

**Known transient restoration glitch:** both independent native runs showed WebKit rejecting deletion of stale render-target/framebuffer/texture handles during restoration. The first restored screenshot was briefly dark with the HUD visible, even though the game reported ready. One transient GL error was trapped. In the continued run the later fully hydrated gameplay frame was visible and no further GL errors were trapped; the first blank and later visible screenshots were about 2.94 software-renderer wall seconds apart (0.30 authoritative simulation seconds). This is **not** a sustained blank or complete failure, but it is a real restoration presentation defect and not proof of instant recovery.

The runtime source and previously retained mocked lifecycle tests already contained the pause/Reload and stale-input cancellation behavior. This audit establishes its behavior with the new graphics pipeline using actual WebGL. Physical iPhone context-loss frequency, recovery duration, startup freezes, and frame rate remain unverified. The simulated loss extension test does not mimic every hardware failure.

The frozen release candidate remains unchanged. See the context recovery before/lost/first-restored/settled screenshots for visual evidence.

## Experimental remediation (not included in the frozen build)

Source inspection traced the rejected deletion calls to disposing old render targets after Three.js had initialized the replacement context's resource caches. A separate one-line behavioral experiment moves sky/HDR/cinematic GPU invalidation into the context-lost handler, before that cache reset.

In one additional actual WebKit run, the isolated mitigation showed **visible textured gameplay on the first restored frame** (direct lighting while measured HDR rehydrates), no stale delete warnings, and zero trapped draw errors through restoration, settled HDR/materials, fresh roll, and cinematic off/on. The existing focused cold-roll and integration lifecycle audits also passed with mocked DOM/GPU.

The experimental candidate changes one runtime file (game.js); the other 297 files are unchanged. Its clean runtime manifest SHA-256 is 3a43b12a3b14e413fa968ce8edaef02af4f846eb4fff3edf14d947f7df73e3f7. The full retained regression suite and physical-phone recovery have not been rerun for this separate patch. It is remediation evidence for the next pass, **not a production patch or replacement deployment**.

Evidence: [exact recovery sequence](visual-audit-evidence/context-exact-recovery-board.jpg) · [isolated mitigation comparison](visual-audit-evidence/context-mitigation-compare.jpg) · [experimental patch](visual-audit-evidence/context-mitigation-experimental.patch) · [mitigation runtime manifest](visual-audit-evidence/context-mitigation-runtime.sha256). The patch is a research-only artifact, not applied to the preview. Apply only to a separate checkout with `git apply --directory=dist research/visual-audit-evidence/context-mitigation-experimental.patch`; rerun full suite and exact native gates before promoting.

An optional older `audit-roll-final-game-lifecycle.mjs` (not one of the 111 retained `npm test` commands) aborts at bootstrap with `Starting relic unavailable` on both the frozen and experimental mitigation snapshots, before reaching context recovery. It does not establish a regression in either context path; the outdated fixture requires migration to the newer roster. The retained focused cold-roll and integration tests passed on the mitigation. Actual context recovery tests above do exercise the real current game.

## Full retained verification completed within the audit hour

At 18:39 UTC, a fresh exact 298-file mitigation checkout verified against the separate SHA256 manifest passed all 111 chained `npm test` commands and `npm run test:graphics-webgl-prefix` (both exit 0). Only `dist/game.js` differs from the reviewed frozen runtime. The actual native context fixture and both focused lifecycle checks also passed. The patch remains deliberately separate and not applied to the already-published private comparison preview or main; full physical iPhone recovery/performance is still unverified.
