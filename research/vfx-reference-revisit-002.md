# Effects-reference revisit (0.0.2; experimental)

User feedback: the previous effects still do not resemble the supplied reference. Reopened the original private 3.8s, 1050×512, 30-fps recording (114 frames, verified hash); no source imagery or pixels are redistributed. The previous visual-audit release is the baseline. No version, main game simulation, damage, hit timing, target, control, camera, art-style, or hosted site changes in this working copy.

## Observation and decisions

| Family | Reference morphology | Prior audit build | Revised treatment |
|---|---|---|---|
| Frost | Broad jagged angular transparent/blue slabs, scattered falling fragments, low diffuse frost ground wake | Narrow pale repetitive upright spires, tiny white tracks | Dense splayed four-sided fractured shapes, contrasting darker blue/cyan facets, short nonuniform eruption/shatter pulses and pooled GPU fragment motion, blue plume/wake |
| Storm | Tangled irregular branching filaments embedded in broad low blue-violet plasma | Small mostly disconnected needles/glow | Broader low mantle; flowing multi-fork ground wake over the traveled path, bright selective filaments instead of white comets |
| Cinder | Orange-red dense billowing flame sheet, bright smaller core, darker edge and smoke | Bright wire rings and separated flame fence | Richer red-orange low annular mantle, varied fire tongues using original procedural flipbook, warm selective hot crests, subdued hard rim |
| Waltz | Concentric offset sweeping C-like crescents, saturated orange/red body, hot accent and ember fringe | Thin noodles; first revision gold folded-puddle | Three separated, tapered curved ribbons at different heights and radii; soft trailing extension behind unchanged authoritative sector; brighter outer crease, richer red body and sparse animated ember flecks |
| Shell | Full blue translucent spherical cellular shield with legible cell seams | Stacked rings + faint shield | Full curved shell with larger, brighter cells, no detached belt/crown in normal motion; reduced-motion stationary cue retained |
| Melee trails | Filled saturated sweeping crescent with hot outer edge | Thin overbright short traces | Existing exact mesh-mounted paths have stronger colored bodies and wake taper, lower white ridge radiance; no increased geometry radius, sampled stations, hit timing, or history capacity |

All new forms are original procedural digital game VFX. The existing source-independent analytic/baked fire plume atlas remains unchanged. The reference supplies silhouette, temporal structure, color hierarchy and layering, not source art.

Useful methods: [Epic Niagara flipbook baker](https://dev.epicgames.com/documentation/unreal-engine/niagara-flipbook-baker-quick-start-guide-in-unreal-engine) demonstrates pre-rendering expensive volume-like motion to sprite atlases; the game keeps its existing single atlas/no additional requests. [Blizzard Diablo IV December 2021 development update](https://news.blizzard.com/en-us/article/23746639/diablo-iv-quarterly-updatedecember-2021) describes effect scaling and visual legibility; this pass prioritizes saturated bodies and controlled crest brightness, not indiscriminately more bloom.

## Invariants

- Four effects-authoring runtime files here, plus independently revised contact module from the contact specialist: `aoe-protocol-fx.js`, `elemental-fx.js`, `forge-motion-trace.js`, `spell-fx.js`. The merged fifth file is `combat-fx.js`; game module byte-identical to exact frozen visual-audit preview.
- AoE maximum 5 draws, Reduced Motion 2 draws, thirteen fixed meshes; six prebuilt geometry families; no per-cast textures or retained allocations.
- Spark core center and hit radius remain exact (.22m). Cold cluster height is scaled for purely visual pulses. The Waltz range/arc logic is unchanged, with a fading decorative swept wake behind the active sector. Halo contact radius function is unchanged.
- New focused audit exercises 2160 presentation variants, 720 cold growth phases (scale .34–1), unchanged gameplay-state JSON, exact core radius / centers, retained quiet shield markers. No new combat authority.
- Existing direct tests cover 1440 palette states, 732 AoE render states, 1464 duplicate-frame repeats / zero duplicate transform writes, 112623 pooled and finite-resource presentation frames, and 270 melee tempo/motion cases / 9705 samples with maximum station-to-mesh error 0.00000423m and max live endpoint error .0117m. GPU visual evidence is a separate gate from source tests.
- Reference is a sprite-grid showcase with isolated black backgrounds and larger effect framing. Actual gameplay remains phone-size isometric with player/target readable. This is not claimed as exact 1:1 parity, true volumetric simulation, physical iPhone or 120Hz validation.

## Render evidence and review

The first actual WebKitGTK WebGL revision captured three active ages for all five evaluated families, all GL error 0, four-pass post active. Independent review found stronger Halo/Waltz/Shell, but rejected Frost and Storm as still too narrow/white. The second revision responds with phase-separated ice growth, stronger opposing facets, tangled wake filaments and truly separated concentric waltz arcs. Actual second-pass adjudication appears below.

## Independent adjudication after revisions 2 and 3

- Storm **qualified pass**: connected branching streaks embedded in blue-violet wake, median local box occupancy .32–.41 vs prior .20–.27; near-white 6–7% rather than detached white comets. All three active phases matched enemy HP73 and age.
- Cinder Halo **qualified pass**: warmer red/orange mantle, visually continuous body, smaller hot ridges and softened ring. Three phases matched enemy HP67.
- Waltz **qualified pass**: three distinct concentric concave sweeps with saturated orange and narrow hot crest. Closest tested motif to reference. Matched HP76/76/67 across three phases. The active sector/radius remains exactly the same.
- Temper Shell **qualified pass for readability and geometry**: true single translucent cell envelope, no floating hard double bands, player readable. Old reference comparison uses Thunder tint, new example uses Glass Choir; geometry comparison only.
- Frost Sparks **partial but improved**: original V1 still white towers; V2 darkened too far; V3 restores selective bright edges on blue lower pulsing shards, keeps blue ground wake. Three combined actual phases matched HP73; independent local near-white ~3–4% vs V2 0% and visible pixels +8–17%. The user reference is a larger dramatic crystal burst; .22m spark radii limit scale and are unchanged.
- Cold Halo **partial**: three combined real phases show large distinct icy facets on an expanding frosted ring, HP67 at equivalent pulse ages. Some shapes remain chunky compared with complex interleaved fractured blades of reference; do not claim exact match.
- Mounted melee trace source geometry, bounded opacity, grip stations and 270 motion cases passed; the full native software entry-point contact test had only 1 sampled trace point (0 draws at that instant) at sparse rendering cadence. Real native trail visibility remains unverified; do not present a successful capture that did not occur.

Actual game comparison boards delivered privately to the owner. [Numeric matched middle evidence](visual-audit-evidence/vfx-reference-revisit-evidence.json).

Prior game comparison images came from the historical audited captures, which used slightly different arena surface hydration and lighting. Crop and ages match where indicated; comparisons judge effect shape/color, not isolated pixel differences or production iPhone performance. V2 captures prove non-frost effects on that runtime iteration; V3 only adjusts cold-specific shader/geometry, and cold cases were captured against the final combined contact+VFX runtime.

## Final bright-scene and motion preference check

On the exact combined frozen runtime, actual 390×844 WebKit WebGL captured all six active states with GL error 0 and four cinematic passes. Clear Noon direct lighting was active, not a claim that the measured day HDR conversion had completed. Cinder Halo retained warm saturated readable flames and clear target/actor at .200/.417/.767 seconds, enemy HP67. With a QA-only browser media preference emulation, Storm Sparks showed its quiet grounded circular markers with branching/wake hidden, at .150/.433/.783 seconds, enemy HP73. The underlying combat event remains the same. Actual bright and quiet phases (delivered privately) · [Numeric evidence](visual-audit-evidence/vfx-reference-revisit-bright.json). Physical iPhone Safari, sustained FPS and actual device Reduce Motion remain unverified.

## Final combined release, December 23 UTC

The five runtime files and both new focused tests were byte-verified on the branch. All 111 retained commands exited 0 on the exact combined candidate; the two new audits (2,160 + 256 checks) and actual Three r180 browser shader-prefix regression also passed. All 298 game runtime files matched the published archive. Runtime manifest SHA-256 `7d6037c94495dd8e7759422c2febd182fc5d30c26bc368d7ef0fc2f746c4eb80` (paths prefixed `dist/`). Native contact gameplay: Carillon Maul Bell Rook 85→34, combined Sunken Crown 85→57; four cinematic passes active, GL0, return to idle. Contact effects use the same 4 lanes × 12 points, stronger core, fading secondary colored body and smoke; quiet ring preserved. Bright normal Cinder Halo and reduced-motion Storm passed real 390×844 WebKit across three active phases each, no GL errors; day HDR had not finished loading. Frost not at reference parity and actual weapon trail rendering under host cadence remains unverified. Physical iPhone and sustained 120 Hz not tested. Prior live builds and main runtime unchanged.
