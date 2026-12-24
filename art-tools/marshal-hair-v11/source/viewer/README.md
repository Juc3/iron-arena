# Separate V11 hair viewer QA

Native desktop WebKitGTK software WebGL at phone-width portrait is used here,
not a physical iPhone or Safari benchmark. Chromium Playwright launch failed because
the installed wrapper points to an unavailable executable.

`native-baseline/finished.json` is the completed baseline full test:
- actual exact V10 imported and rendered (13 primitives, 356,730 triangles);
- front, three-quarter, profile, back and isometric camera captures;
- studio, crosslight and moonlight states rendered;
- all visible controls at least 44×44 CSS px, no horizontal overflow at 390×844;
- actual WEBGL_lose_context extension triggered fallback with exact V10 still.
- no errors before induced context loss.

The R1 fixture uses the exact early intermediate card GLB, not final art approval;
do not publish it. Runtime manifest remains baseline-only until parent stages a final
candidate. Test-only server inserts QA script in a dedicated localhost endpoint
without changing app source served in deployment. The stored output PNGs are real
WebGL canvas captures, not Blender renders or generated images.

Re-run: `qa/run-native.sh runtime qa/native-output 126 8130 390 844 index.html`
or append `index.html?no-retry` to avoid the second browser load after context-loss test.
Use another display/port for simultaneous tests. Native host/xorg helper locations
are environment-specific; the Playwright harness is provided for systems with Chromium.

`native-landscape/finished.json` completed independent 844×390 WebKit run,
all 13 controls >=44×44 with no horizontal overflow, five views and three
light presets, context-loss fallback and actual Light 3D retry at DPR 1.
The R1 draft comparison succeeded in loading and rendering the candidate,
206,994 total tris with 13 draws, one alpha MASK and one directional material;
selection retained exact baseline camera angles/zoom/light. Multiple actual
new groom views rendered without GL errors, but the WebKit process ended
during the extended run while parallel jobs were active. No complete
round-trip certification of that draft. Final candidate must be tested
separately with a shorter focus run.

## R4+V6 exact combined candidate (rejected visual pass)

`native-r4-v6/finished.json` passed all technical browser controls and captures:
13 draws/161,614 triangles, 4 MASK directional materials, UV/tangent and normal
textures present, 4 MSAA samples; fixed camera crosslight change exact; zero WebGL
errors. **Appearance failed:** facial cards virtually disappear in live browser
at normal inspection scale; rear has broad exposed scalp holes. These are
demonstrable in `candidate-front.png`, `candidate-hero.png` and
`candidate-back.png`. Do not publish R4 or describe it as approved.

The isolated `native-alpha-probe/` test mutates the facial material *only* in
test JavaScript to compare threshold 0.30, 0.15, 0.08 and 0.02 while holding
actual front view constant. At 0.15 facial hair is still nearly invisible;
0.08 and 0.02 reveal distinct shape but dark, almost brown-black fibers.
Exact embedded 1024² V6 atlas alpha mean 25/255; 0.30 cutoff coverage 11.3% base,
6.1% at box-downsample MIP32 and 4.7% MIP64. There are 818,870 fully transparent
texels with median RGB [0,0,0], which darken conventional filtered mips.
Spoken to facial lead and requested coverage-preserving alpha and RGB dilation;
no published runtime overrides or model modifications.

## R8+V9 selected private visual candidate

Exact frozen GLB SHA-256 e863a444e955a592db9c195de28caaad602c457607d9a809959e58c5dfc5b54b.
`native-r8-v9/finished.json`: native WebKit 390×844 direct candidate load,
15 draws/175,828 triangles, 5 directional MASK material primitives with UV,
tangent, normals, depth writes, and 4 MSAA samples. All five angles and
studio/crosslight/moon captures passed without GL errors. Actual browser
visuals show restored facial hair and largely closed rear gaps compared with
R4, after preserving RGBA coverage and adding scalp backing/rear sweeps.
Browser facial color remains taupe/gray compared with offline silver.
A few small rear scalp pinholes and stylized clump/card borders remain.
Selected as owner visual review, not claim of exact concept fidelity,
full rig stress clearance or physical iPhone gameplay performance.
During isolated QA the exact Blender hero render initially had not yet
finished, so a 404 occurred for that optional fallback; all four exact
Blender posters are now staged and verified in the actual runtime.
