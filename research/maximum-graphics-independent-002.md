# Maximum graphics — independent entry and cadence audit

## Verified rendering policy

The existing browser game already requests each next animation frame and advances authoritative combat and physics on a fixed 60 Hz clock. The maximum profile raises spatial rendering quality without changing that clock. The render loop remains uncapped, so it can consume 120 callbacks per second **when the browser and device actually provide them**. The presentation clock may fill duplicate fast windup/recovery render samples but does not move authoritative hit, recovery or reserve decisions.

On a 390×844 CSS viewport at DPR 3, world resolution scale increases from the former Detail cap of 1.55× (about 0.79 million pixels) to 3× (2,962,440 pixels). The 3.6-million-pixel cap and actual GPU maximum texture dimension constrain large screens. Standard character geometry remains available; Ultra 288,880 total roster triangles is loaded by default instead of 144,440 Standard. Main shadow map requested size is 4096 instead of 2048, capped by hardware. Volumetric cloud cache increases from 416×208/16 integration steps to 576×288/24 steps; a bounded loop now actually evaluates up to 24 steps. Cloud refresh interval is .35s, slower than the former .25s to control amortized work. Screen-weather overlay increases Detail raster/detail cap and 40→60 updates per second. HDR bloom strength increases .17→.205 and existing spatial antialiasing remains; there is no hardware ray tracing or temporal accumulation claim.

Apple's [ProMotion optimization guidance](https://developer.apple.com/documentation/quartzcore/optimizing-iphone-and-ipad-apps-to-support-promotion-displays) explains that 120 Hz depends on display/device conditions and native timing hints. Those native `CADisplayLink`/Info.plist APIs are not available to this hosted browser game. WebKit's [120 Hz requestAnimationFrame discussion](https://bugs.webkit.org/show_bug.cgi?id=173434) and [WKWebView high-refresh feature request](https://bugs.webkit.org/show_bug.cgi?id=294338) document browser/embedded view limits; Safari settings, Low Power Mode and thermal conditions may limit cadence. The game reports observed render callback intervals, not assumed refresh. See [Three.js WebGLRenderer](https://threejs.org/docs/pages/WebGLRenderer) for renderer pixel-ratio and render-target semantics.

The visual preference migration intentionally upgrades older low-quality choices once to honor the requested default: Detail, Ultra, enabled film/camera-motion/atmosphere/trace/bob/roll accent and 200% existing screen-weather intensity. It retains selected sky, screen-weather style (including Off), art style, equipment, control settings and gameplay speed. Existing accessibility Reduced Motion still applies. Later explicit lower choices survive reload; an unavailable Ultra packet leaves Standard playable and the current selector truthful. User can choose a lower quality tier and switch geometry independently.

## Exact independent gates

Run `node audit-max-graphics-cadence.mjs`. It uses the real game source and actual vendored Three.js/GLB parsing inside the project's established instrumented mock DOM/renderer fixture. It does not change runtime source or use synthetic results as real GPU measurements.

- Boot with legacy low visual settings: verified actual migration marker, 3× DPR3, requested 4K shadow, 24-step cloud preset, on cinematic effects, actual 288,880 Ultra triangles cached before the first visible frame, selected nonvisual preferences preserved.
- Twelve quality/cadence combinations: Steady/Auto/Detail × 30/60/90/120 offered callbacks per simulated second. Every case rendered once for each provided callback in the mock renderer and advanced exactly 60 physics ticks. All ended with identical player movement (x=1.830064809539154, z=-5.169935190460844 from initial x=0,z=-7), reserve 100. No game clock changes. This tests scheduler responsiveness only; it excludes GPU draw timing.
- Explicitly lowered Steady/Standard, disabled film and camera blur, lowered weather intensity 40%, disabled atmosphere/traces, and re-executed the entire game entry. All choices persisted, Standard 144,440 loaded without cached Ultra despite the maximum default.
- Five actual resize/quality cases were exercised through the runtime sizing function. Texture caps also constrained shadow targets:

| CSS viewport | DPR | Simulated max texture edge | Selected scale | Drawing buffer pixels | Requested shadow edge |
|---|---:|---:|---:|---:|---:|
| 390×844 | 3 | 2048 | 2.4265 | 1,937,408 | 2048 |
| 844×390 | 3 | 2048 | 2.4265 | 1,937,408 | 2048 |
| 430×932 | 3 | 8192 | 2.9972 | 3,597,384 | 4096 |
| 1024×1366 | 3 | 8192 | 1.6043 | 3,597,622 | 4096 |
| 320×568 | 2 | 1024 | 1.8028 | 589,824 | 1024 |

- Forced Ultra packet failure on a full boot: playable Standard first frame, 144,440 triangles, uncached, selector Base and explicit retry explanation.
- Reran `node integration-audit.mjs` on the final candidate including moved Ultra preparation just before the first animation frame. Maximum startup, retired inventory, Endless, defeat return, tempo, charge, legacy spell behavior, armed idle and the existing interactive entry smoke all passed.
- Actual cloud Chrome opened the maximum-runtime snapshot: observed the loading label “LOADING ULTRA MACHINE 5 / 6” followed by an arena screenshot with equipped Sunken Crown and visible HUD, no loading overlay or blank/crash. The cloud browser is desktop-size software-rendered. Interaction was deliberately not measured under overloaded browser observations.

## Limitations and performance tradeoffs

Default maximum is intentionally expensive; the 3× phone-sized scene buffer has approximately 3.75 times the pixel count of the old 1.55× Detail profile before post passes. A 4K shadow map also has four times the texel count of 2K. The hardware texture edge cap is not a memory/thermal/sustained-performance guarantee. Dynamic resolution remains available through Auto or Steady; maximum mode prioritizes fidelity. 120 callbacks in mock tests are not evidence that a physical iPhone renders at 120 FPS. Confirm real handset frame statistics and sustained thermal stability, especially during many simultaneous spell/weapon effects. Existing Reduced Motion and cel/source-art inspection direct-render compatibility remain important.
