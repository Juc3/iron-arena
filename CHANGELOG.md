# Iron Arena changelog

## 2026-12-22 — Graphics Lab (0.0.2, experimental)

- Separate R5-derived [graphics-overhaul branch](https://github.com/Juc3/iron-arena/tree/lab/graphics-overhaul): measured daylight/night HDR lighting, new tiled PBR maps, articulated ground contact shadows, optional cinematic bloom and spatial AA, and depth-aware camera-motion blur on Detail. Main gameplay and existing releases are unchanged.
- [Rendering research, quality presets and tradeoffs](https://github.com/Juc3/iron-arena/blob/lab/graphics-overhaul/research/graphics-overhaul-002.md) · [independent shader and lifecycle evidence](https://github.com/Juc3/iron-arena/tree/lab/graphics-overhaul/research/graphics-audit). Full moving-object TAA, local ray-traced reflections and physical iPhone performance remain unverified or unimplemented.

## 2026-12-22 — Arsenal Lab (0.0.2, R5 verified)

- Concept-art-first 15-prop and area-effect research trial, based on the verified Animation Lab. Source and incremental changes: [lab/arsenal-mega](https://github.com/Juc3/iron-arena/tree/lab/arsenal-mega), [plan and audit gates](https://github.com/Juc3/iron-arena/blob/lab/arsenal-mega/research/arsenal-mega-plan.md).
- The R5 test build contains all 15 original concept-derived models, 20 equipment choices, three new area abilities and standalone Studio inspection. [R5 release and test evidence](https://github.com/Juc3/iron-arena/blob/lab/arsenal-mega/research/arsenal-r5-release.md) · [exact runtime commit](https://github.com/Juc3/iron-arena/commit/96327ceaee9b69b0842a5dbe27ffc6bc36ea08b6). Current public runtime unchanged; physical iPhone performance still unverified.



## 2026-12-21 — Isometric Field Study (0.0.2)

- **Cel-Shaded · Ink & Brass:** Praetor’s raked crown, asymmetric shoulder guards and reshaped calf plates sit on the existing rig. A true exterior ink contour follows the animated armor through gameplay and inspection, with one additional draw and no fullscreen pass. Other art presets retain their original geometry.
- **Foundry Midnight:** a restrained edge lift helps read the hero’s helmet and armor without raising the sky, floor or cue brightness. Enemy foot warnings use a dark keyline and pale core; the red lock ring, danger footprints, attacks, and hit timings remain intact.
- **Dodge:** a late tap can queue during the end of a normal attack and commits at the first eligible tick. The Roll button shows when it is ready, committed, queueable or queued. Touch cancellation clears the queued dodge; calibrated Rail & Pike timing is unchanged.
- [Research, exact checks and held experiments](research/isometric-field-study-002.md). Desktop Chromium verified selected phone-size WebGL frames and mobile-layout control tests; real iPhone performance is not yet measured.

## 2026-12-21 — Foundry Midnight & Ink (0.0.2)

- Rebuilt **Cel-Shaded · Ink & Brass** with original comic-book contour ink, hard shadow bands and surface hatching.
- Added **Foundry Midnight**, an eleventh world sky with substantially darker fill. Eight arc-lamp fixtures surround the coliseum; four supply local, non-shadow-casting light.
- Added **Lamp effects** under **Debug → Visuals** for comparing shader-based beams, glow and rough floor sheen with direct lighting only. These effects are not hardware ray tracing.
- [Art references and graphics audit](research/foundry-night-and-ink-002.md)


## 2026-12-21 — Armory Moves & Clarity (0.0.2)

- Replaced cosmetic swing variants in normal play with **15 separately selectable moves**. Touch: three named buttons. Desktop: **J/K/L**. Rail & Pike retains its original calibrated attack and input.
- Rivet: Draw Sweep / Vertical Cleave / Rising Return. Anvil: Die Drop / Piston Ram / Foundry Lift. Survey: Gauge Thrust / Wide Rake / Counter Check. Weavers: Cross Cut / Scissor Shear / Double Sweep. Aegis: Gate Shove / Rim Swipe / Bulwark Drop.
- Each attack has a distinct stance, arm path and encounter shape. Double Sweep can contact twice through two independent windows; a dodge during one window neither blocks nor consumes the other.
- Added attack-specific lead steps, planted weight shifts through legs and hips, non-gripping arm counterbalance, four telescoping elbow/knee assemblies and four moving back vents. The Armory widens to keep the whole move in frame. Kept both hands seated on modeled grips.
- Re-authored native 1024² armor color and normal maps, plus a seamless 768² ash floor. Raised mobile Auto's starting scale without adding antialias passes, and staged decoded texture uploads outside committed moves.
- Added a session-local first-dodge trace under **Debug → System**. Reports submission, not GPU presentation, and retains long foreground gaps.
- [54-pattern research](research/forge-attack-study-002.md) · [Move, stance, and clarity checks](research/forge-moves-and-clarity-002.md)


## 2026-12-21 — Weight, Motion & Outer Foundry (0.0.2)

- Added **15 procedural swing paths**, three per weapon, with type-specific timing, two-hand/paired-grip constraints, and a **Play swing** cycle in the Armory. Preserved the existing gameplay contact windows, reach, cost, and damage.
- Added 60 Hz mass and inertia for six chassis and five weapon assemblies: approach/braking, constrained recoil, free-contact yielding, and weight-dependent contact fragments. Updated all ten machine attack tells without moving committed danger footprints.
- Added procedural **forward, lateral, and backward dodges** in regular play. Each direction has its own travel envelope and cadence. The two calibrated roll drills, invulnerability, and reserve cost remain unchanged.
- Removed the first-dodge half-float blur pass in the isometric runtime. A lightweight, optional peripheral accent replaces it. Slow foreground frames no longer discard the roll input; if WebGL restores, play resumes without replaying stale taps.
- Cleaned up Debug into **Combat**, **Visuals**, and **System**. Added a saved **0–200% screen weather intensity** slider, with the same particle budget and protected center.
- Added a continuous scenic exterior with rail remnants, ash fields, workshops and distant ruins. Dynamic orthographic depth keeps the floor visible at extreme fits. Same playable arena, no new collisions or shadow passes.
- [Swing research and audit](research/forge-swings-002.md) · [Weight model](research/forge-physics-002.md) · [Dodge, startup and exterior](research/forge-field-002.md)


## 2026-12-21 — Ink & Brass, orbit, weather, and Practice (0.0.2)

- Added **Cel-Shaded · Ink & Brass** and four optional **Screen weather** effects to Debug. Existing looks and world weather remain available; atmospheric layers stay away from the primary action.
- Added a 5 m automatic target lock for combat enemies without removing manual tap selection. Unlock takes priority until you back out; noncombat drills keep manual selection.
- Added **Camera** hold-and-drag orbit with angle-aware movement, tap selection and foreground cutaway. The game is still orthographic and defaults to its original diagonal.
- Reworked hand and cuff support, Survey’s separate forward grip, Aegis rear clearance, and Anvil rear cap. No combat balance change. Confirmed no hard-part weapon penetration in 160 sampled cases outside intended grip contact; device and between-sample testing remain open.
- Cleared redundant active-combat objective text from the warning floor while retaining the top cue and Practice instructions.
- Added non-damaging **Rail & Pike** and harmless two-charge **Calibration Annex** exercises. Normal combat behavior is unchanged; there are no usable combat spells.
- [Visual and practice notes](research/visuals-and-practice-002.md)

## 2026-12-21 — Foundry Armory (0.0.2)

- Rebuilt the five player weapons with modeled depth on all axes, beveled bodies, real gaps and connected visible hardware. Added hand-aligned grips, bilateral support where intended, and small phase-driven mechanical details.
- Added an in-world record for each weapon with its history, parts, handling and gameplay stats. The paused in-hand viewer can orbit and browse without changing the equipped weapon.
- Confirmed impacts now have distinct short chips or rings, with restrained smoke on Anvil and Aegis, optional metallic audio, and a reduced-motion alternative. No new damage, weapon moves, or spell mechanics.
- [Art and QA notes](research/weapon-art-depth-002.md)

## 2026-12-21 — Isometric Foundry becomes the main build (0.0.2)

- Gameplay now uses the fixed orthographic top-down camera only, with screen-relative movement and masonry cutaway. Model inspection retains its rotatable close-up.
- Tap or click a live enemy to lock on. The selection is a pulsing red-gradient ring on the floor under the machine, never a floating square. Reduce Motion makes the ring static. A repeat tap or empty tap doesn't clear it; tap a different target or use Unlock.
- Preserved joystick drags and two-thumb input, the same Foundry, weapons, machines, and Practice modes. Direct selection doesn't start an attack; unlocked attacks use the character's movement/facing, and a committed swing keeps its sampled direction.
- The original first-/third-person build is archived separately on [versions/0.0.2-perspective](https://github.com/Juc3/iron-arena/tree/versions/0.0.2-perspective).

### Isometric research notes

- Completed the 30-minute specialist pass on camera/readability, weapon moves, and fictional spells. Added the linked phone checklist, spell test plan, and reproducible fixed-step timing fixture. No gameplay changes from this research-only entry.

- [Research index](research/isometric-research-002.md): directional camera/room studies, five weapon roles and ten enemy tells, and a proposed limited spell prototype. These are design and validation notes, not newly shipped spells or rooms.

Current game version: **0.0.2**. Each new change goes here and in the README release history.

## 2026-12-21 — Foundry Combat Lab (0.0.2)

- Default boot is a clear arena. **Debug → Combat bench** equips one of five original weapons, spawns a single selected machine, or clears the floor. Off-center spawns stay in view; at an outward-facing boundary, a new duel stages at the dock.
- Added original meshes and camera-specific procedural carry, windup, strike and recovery for Rivet Edge, Anvil Driver, Survey Pike, Twin Weavers and Aegis Plate. Distinct costs, reach and recovery change the rhythm. Aegis is a bash rather than a guard.
- Added five mounted enemy mechanisms and ten scripted attacks: Bell Rook's Bell Clapper and Bell Skirt, Kilnback's Slag Stamp and Kiln Fan, Loomstalker's Shuttle Shear and Spindle Line, Trunnion's Guide Rail and Track Spade, and Lantern Ray's Prism Sweep and Lens Fold.
- Added integrity, real roll protection, footprint/range checks, stance-aligned player contact, one late recovery input, and restrained contact feedback. Fixed stencils and high-mounted indicators complement an independent text cue; no effect changes damage or camera.
- Combat pursuers plant feet or use their own track/rotor movement and stop tracking during a committed move. They wait for a route out of a committed danger zone where the sampled current movement can escape. This is not a guarantee for every input or device.
- Kept the Foundry’s geometry and paths. Refined cool floor marks, limestone/basalt contrast, and furnace light without adding arena batches. Circuit, Dodge timing, and Free floor are still noncombat.
- [Research and QA](README.md#foundry-combat-lab--002)

## 2026-12-21 — Foundry moveset design study (documentation)

- Added a 20-minute specialist research record: five machine roles and 15 move/recovery concepts, three fictional boss concepts, weapon and ability families, iPhone-focused cue design, synthetic camera/movement/reserve checks, and a prioritized noncombat experiment.
- No gameplay, rendering, model, or version changes. The Foundry build at that point remained noncombat.
- [Foundry field manual](research/foundry-combat-design.md)

## 2026-12-21 — Art Styles Lab (0.0.1)

### Character geometry

| Model | Original triangles | High-detail triangles |
| --- | ---: | ---: |
| Praetor Vane | 30,008 | 60,016 |
| Kilnback | 3,804 | 7,608 |
| Loomstalker | 3,552 | 7,104 |
| Trunnion | 9,500 | 19,000 |
| Bell Rook | 9,312 | 18,624 |
| Lantern Ray | 9,744 | 19,488 |
| **Total** | **65,920** | **131,840** |

- Added 53 shallow relief panels on larger model faces, with modeled beveled edges. Adaptive tessellation accounts for the remaining increase. Materials, primitive slots, named articulation, and original vertices remain intact.
- Added a reversible, on-demand density switch. It swaps only geometry, does not reset the session, and preserves the regular startup download. Original and high meshes use the same 211 authored primitive slots.
- Retained a deterministic generator and a Three.js loader audit for all six GLBs.

### Art and controls

- Added Cobalt Noir, Ivory Monument, and Ember Graphic alongside Original Foundry. They change the character finishes, stone, and lighting with no new render passes or textures.
- Consolidated appearance, mesh detail, weather, graphics quality, perspective, camera bob, motion blur, model inspection, and diagnostics under **Debug**. Kept move/look, roll, lock, target cycle and practice in play.
- Saved lightweight display preferences locally; kept detailed meshes optional for each launch. Preserved all weather choices, patrols and drills. No attacks or damage.

## Earlier 0.0.1 updates

- **Training Shift:** south-facing dock, marked approach, distinct held target locks and completed locked-roll check; dodge timing, free floor, deterministic reset, visible recovery feedback, contrast and WebGL recovery fixes. [Souls design study](research/souls-design-study.md).
- **The Foundry:** original six-model Blender roster, Roman Foundry court, ten weather presets, first-/third-person movement and model inspection.
- **Art & Motion Lab and first playable:** layered armor, planted footwork, 256 idle variants, optional motion effects, touch controls, and the core roll and lock audits. See the [full release history](README.md#release-history).

## December 21, 2026: test build log

These are test builds, not updates to the production game.

- **Praetor Motion Lab:** Blender-authored character and one grounded, two-handed attack; frame scrubber and silhouette comparison. [Source, notes and checks](https://github.com/Juc3/iron-arena/tree/lab/praetor-motion)
- **Animation overhaul:** new player idle, gait and dodge motion, 15 player attacks and 10 enemy attacks, plus the isolated Die Drop comparison. [Source and test changelog](https://github.com/Juc3/iron-arena/tree/lab/animation-overhaul)
- **Endless & Ink (test available):** exterior-only ink, a cleaner playfield, Endless bouts, distinct enemy attacks and hit effects, revised coliseum materials and lighting, weapon ready carries and balanced walking, Standard/Ultra meshes, vertical zoom, and an editable touch layout. [Source, checks, and detailed changelog](https://github.com/Juc3/iron-arena/tree/lab/endless-ink)
- **Endless & Ink follow-up:** ink now sits inside Praetor’s visible silhouette, and the cel treatment extends across the scene. Hold Camera and drag up to zoom in or down to zoom out, without tilting the view. Horizontal drag still rotates. Defeat automatically restores Praetor at the dock and clears the fight. [Follow-up source and checks](https://github.com/Juc3/iron-arena/tree/lab/endless-ink) · [Camera zoom fix](https://github.com/Juc3/iron-arena/commit/3c6e1da90637eb451b65276f0380a57edefaea5d)
- **Foundry assets, tempo and combat depth (public test available):** all six original roster models refined, richer weapon props and stonework, 144,440 Standard / 288,880 Ultra roster triangles, 115% default gameplay tempo with 100% and 125% alternatives, 15 choice-led hit-confirmed combos, five opt-in hold-to-charge finishers, and Arc Lance / Flux Pin / Temper Shell protocols. Phone-size preview identified a Cast/Lock overlap; the corrected layout was audited across five viewport sizes. [Detailed changelog and source](https://github.com/Juc3/iron-arena/tree/lab/endless-ink) · [exact test commit](https://github.com/Juc3/iron-arena/commit/59153275b7d6d570a0ea542750e623df2e05aaad). Older production gameplay unchanged. [Public playable test](https://iron-arena-endless-test.freshbunch13.chatgpt.site).

## December 22, 2026: animation mega-swarm lab

- **Animation Lab (separate 0.0.2 test):** successive verified checkpoints refine full-body attack performances, planted locomotion, ready and idle motion, combo handoffs, casting and damage reactions, enemy articulation, and an Armory replay with visual variants and playback speeds. The existing public game is unchanged. [Lab source and full changelog](https://github.com/Juc3/iron-arena/tree/lab/animation-mega-swarm) · [Research and alternatives](https://github.com/Juc3/iron-arena/blob/lab/animation-mega-swarm/research/animation-megaswarm.md) · [Implementation metrics and limitations](https://github.com/Juc3/iron-arena/blob/lab/animation-mega-swarm/research/animation-megaswarm-implementation.md).
