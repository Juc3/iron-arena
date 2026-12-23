# Daytime and cel-shading visual follow-up

**Audited runtime:** SHA-256 c9a239d0a23bc54a269d3c0c34d579ec3d7d3b6da2775a57d6949ea63188aa16 (298 verified runtime files; unchanged).

## Scope and method

Actual Linux WebKit software WebGL2 renders at 844×390 landscape and 390×844 portrait, DPR1. Seven matched ready-state gameplay captures per aspect ratio (14 total): Moonlit Night Original at spawn and gate; Clear Noon Original at spawn and gate; Clear Noon Ink & Brass at spawn and gate; Moonlit Night Ink & Brass at gate. The gate pose is reachable in gameplay at 80% camera zoom. The test harness selected the same poses and used the existing game settings to switch weather/style. It drained existing decoded texture/HDR queues to obtain comparable ready states; no production scene or gameplay source was modified.

## Results

All 14 captures had measured matching night/day HDR, 9/9 architecture maps, 3/3 floor maps and 6/6 armor maps applied, GL error 0, and no context loss. Original cinematic post remained active; Cel intentionally bypassed it (reason: cel). No shader compiler or invalid-operation errors logged. After the style/HDR round trip, both 26-map GPU atlas sample passes returned zero GL errors.

| Aspect | Night Original | Noon Original | Noon Cel |
|---|---:|---:|---:|
| Landscape median inlay contrast | +0.173 | +0.222 | +0.246 |
| Portrait median inlay contrast | +0.173 | +0.228 | +0.247 |
| Landscape median frame luma | 0.293 | 0.402 | 0.350 |
| Portrait median frame luma | 0.291 | 0.405 | 0.347 |

Inlay contrast means paired sRGB luma differences between projected sunwheel ray centers and neighboring slate at the default spawn, using 144 landscape and 68 visible portrait samples. Positive contrast above +0.035 covered 99.3%, 99.3%, and 100% of landscape samples, respectively; 98.5% in each portrait state. Near-white luma >0.97 occupied under 0.01% of every landscape frame and 0% of the portrait frames. This supports legibility, not a universal aesthetic score.

## Independent visual assessment: qualified pass

- Clear Noon retains photographic slate, worn inlay, grounded guardian silhouettes and gate structure. It brightens the scene without flattening it into blank colors. Daylight does make original cutaway edge fragments more visible.
- Ink & Brass visibly changes the hero, world lighting and palette; the hero perimeter stays attached rather than floating as a detached halo. Some natural dark armor seams remain. The environment is not explicitly ink-outlined on every object.
- Cel drainage trim becomes a somewhat flat pale blue/gold band. Cel-night highlights near the warm beam form irregular, patch-like shapes; this is an art-polish issue, not evidence of floating geometry. Original cutaway remains visibly fragmented at side boundaries.
- No technical regression from these tested switches. The cel treatment is an original stylization and does not yet achieve exact Borderlands/reference art fidelity. The cinematic concept's gate scale, upper massing and atmosphere remain future work.

## Evidence

- [Landscape: seven matched actual captures](visual-audit-evidence/release-final-daycel-landscape-board.jpg)
- [Portrait: seven matched actual captures](visual-audit-evidence/release-final-daycel-portrait-board.jpg)

These are actual software WebKit browser renders, not artwork or a physical iPhone benchmark. No claim of physical iPhone performance, 120Hz, or exact concept reproduction; no deployment changes.
