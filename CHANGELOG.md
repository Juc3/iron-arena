# Iron Arena changelog

Game version remains **0.0.1**. Each new change goes here and in the README release history.

## 2026-12-21 — Foundry moveset design study (documentation)

- Added a 20-minute specialist research record: five machine roles and 15 move/recovery concepts, three fictional boss concepts, weapon and ability families, iPhone-focused cue design, synthetic camera/movement/reserve checks, and a prioritized noncombat experiment.
- No gameplay, rendering, model, or version changes. The current Foundry remains noncombat.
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
