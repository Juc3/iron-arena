# 0.0.2 combat QA and research

## Sources and Foundry decisions

- [Apple, Game controls](https://developer.apple.com/design/human-interface-guidelines/game-controls): keep frequent actions at least 44 × 44 points, respect safe areas, and give players large movement and camera zones. For the browser build, use 44 CSS px as the audit floor at nominal mobile scale. Treat Attack, Roll and Lock as frequent actions; test their actual hit positions in a real browser instead of relying on button CSS alone.
- [Apple, Design advanced games for Apple platforms](https://developer.apple.com/videos/play/wwdc2024/10085/) and [Design great interfaces for handheld games](https://developer.apple.com/videos/play/meet-with-apple/243/): keep essential labels readable, preserve space for the thumbs and keep distance from the Home indicator and Dynamic Island. Try the layout across orientation changes, not just a narrow desktop window. An emulator without cutouts cannot validate this final check.
- [Bandai Namco, Elden Ring Combat Guide](https://www.bandainamcoent.com/news/elden-ring-introduction-part-4-combat-guide): distinguish each animation’s commitment and let the player read the result. For Iron Arena, track startup, active contact and recovery; use separately tuned curves, not real-world handling instructions or a copied moveset. Test that attacks complete in both perspectives and that a dodging test is not mistaken for an animation cancellation or a touch failure.
- [Game Accessibility Guidelines, full list](https://gameaccessibilityguidelines.com/full-list/): essential cues should not rely on color alone and transient cues should remain near the eye-line. In the Foundry, use visible body/mechanism movement plus a labeled HUD cue; make sure the warning still reads in each art style, without sound, and with reduced motion.
- [Playwright browser differences](https://playwright.dev/docs/browsers) and [emulation](https://playwright.dev/docs/emulation): browser device profiles reproduce interaction and viewport properties; they do not run iOS Safari or measure Apple GPU/thermal performance. Linux WebKit is an intermediate engine check if available, not hardware verification.

## Audit route

1. Fresh entry: the arena stays geometrically unchanged. Combat floor starts empty, Lock refuses politely without a target, and equipment/roster controls are in Debug rather than over the field. Existing Practice is explicit to prevent automatic deployment of all five enemies.
2. Equip each of the five families in both views and check for procedural phase transitions, readable held silhouette, no first-person intersection with the sight line or third-person shoulder clipping, and a clean return to idle. Confirm weapon selection persists through camera changes.
3. Spawn each mob once via Debug. Lock follows the new mob and acquires no stale targets after clear. Watch each mob’s startup, active and recovery; then try standing, rolling early, rolling through, and returning to range. Confirm complete dodge is different from missed contact.
4. Try at 320 × 568, 390 × 844, 430 × 932, 568 × 320, and 844 × 390, plus portrait/landscape mock display insets. Test hit-testing at Attack/Roll/Lock button centers, Attack versus Roll overlap, and Debug's horizontal overflow. On iPhone also check lock orientation, two real thumbs, notch/home gesture edges, rotation, and 5–10 minutes of sustained combat.
5. Hold inputs while opening Debug or putting the tab in the background. Check roll/attack don't remain queued after cancel or resume, and that fight phase/health freezes while a dialog is open.

## Reproduce

From the repository root, use Playwright and an installed browser (optional development dependency, not shipped):

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium webkit
node audit-combat-browser.mjs
BROWSER_ENGINE=webkit node audit-combat-browser.mjs
UI_ONLY_QA=1 CHECK_BOTH_MOVES=1 CHECK_MULTITOUCH=1 node audit-combat-browser.mjs
BROWSER_ENGINE=webkit UI_ONLY_QA=1 LAYOUT_ONLY=1 node audit-combat-browser.mjs
```

Install Playwright externally or set `PLAYWRIGHT_ROOT` to a local package path. Set `BROWSER_BINARY` for a separately installed compatible binary. The script starts a loopback-only server unless given an existing release URL. Source assertions and screenshots do not, by themselves, validate readability or hit feel on real hardware.


To isolate game interaction from slow cloud software compositing, `UI_ONLY_QA=1` uses a local dev-server response rewrite: render the first actual WebGL frame and keep all simulation, DOM controls, and scene transforms, but skip ongoing presentation. This is narrower than running an unmodified continuous frame loop. Set `CHECK_BOTH_MOVES=1` to also observe both named windups per mob. Set `LAYOUT_ONLY=1` for the layout subset, and optionally `CAPTURE_QA=<existing writable directory>` to composite and capture extra checkpoints. The harness refuses the rewrite against remote URLs.

## Findings and refinements

- The weather engine and sky preset files remained byte-identical to 0.0.1. Arena material and lighting refinements changed the source hash without moving the stage. The separate arena layout audit matched geometry, transforms, and light positions to baseline: 20 bays, 1,433 instances, 38 batches, 39,800 main triangles, and 22,940 shadow triangles.
- A 29,184-case CPU fixture swept radii 0–17.37 m, 128 azimuths and 12 view directions. It exercised 25,248 local spawns and 3,936 dock fallbacks. For the fallback, apply the encounter's actual dock reposition. All resulting targets were 3.35–4.9 m away, within 0.13 radians of the start heading, and clear of the arena wall margin.
- Initial browser measurements found Attack covered part of the Reserve rail at all three tested portrait widths. Narrow landscape also let the attack control intrude into the objective's horizontal footprint. The repair moved Reserve below the thumb row, gave Attack the exact same right safe-area base as Roll plus a 9px gap, and reserved both side gutters for combat controls. A follow-up synthetic 34 px bottom inset still exposed a wrapped Reserve label; keep that visible label single-line without dropping its accessible description.
- A simulated neutral stance reached both named moves in enemy sequence for four of the five chassis in the first two attacks. Slow Kilnback's early seek fallback instead chose Kiln Fan twice when coming from the 4.7 m dock placement. Starting with its long-range fan makes the next close-range stamp reachable without raising its approach speed. Chromium UI-only QA observed both authored names on all five machines from the regular dock.
- Chromium and Linux WebKit both exercised actual touch taps and selectors in both camera views: all five equipped weapons progressed from idle through active and recovery; every mob spawned, became lockable, entered an attack, and cleared without stale lock. A stationary player lost integrity, Debug held phase and health stable, Circuit stayed noncombat, and returning to Combat Lab restored a full-health empty floor. The phone-shaped contexts use Linux browsers, not physical iPhone Safari, and do not verify thermal behavior or notch gestures.
- Final two-engine layout retests passed with a locked Lantern Ray in third person at all five normal dimensions, portrait top/bottom mock insets (47/34px), and landscape side/bottom mock insets (47/21px); all three frequent controls remained hittable and at least 44px. First-person lock left the combat text visible while hiding the redundant objective card. Chromium CDP additional two-touch sequence kept the joystick held while the second thumb triggered Attack; browser cancellation released the stick without leaving a stale touch owner.
- Composited checkpoints showed the arena, visible Rivet Edge and Lantern Ray with its lock/cue in both perspectives. The Linux WebKit software output showed dark flecking under Ray wings versus smooth Chromium output; verify on a physical iPhone before changing shadow/material parameters or claiming pixel parity.
