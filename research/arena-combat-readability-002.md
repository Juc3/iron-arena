# Foundry Court: combat readability pass (0.0.2)

The Foundry is still the same 18 m circular practice space: twenty bays, four monumental tunnels, the center compass, the drain rails, and gate lighting. Geometry and positions stay identical so a player's learned footing and camera routes remain useful.

## Direction and sources

- FromSoftware's [Dark Souls: Design Works developer interview](https://www.barnardtranslations.com/post/dark-souls-design-works) describes deciding the layout/activity before refining the detail, and emphasizes a cohesive architectural reference. Here, the work is palette and finish; it does not change the established Roman/industrial level.
- PlayStation's [Bloodborne environment and lighting overview](https://blog.playstation.com/?p=137340) describes moon, lanterns, and fires as local light sources. Retain warm furnace pools at the perimeter against cooler basalt, rather than distributing that same glow over the floor.
- The [official Elden Ring starter guide](https://en.bandainamcoent.eu/elden-ring/news/elden-ring-starter-guide-tips-know-playing-the-game) describes cues that also exist in the environment. Use that hierarchy, not a lookalike marker: the compass is familiar cool, non-emissive enamel; the active combat stencil owns the bright amber cue.
- Bluepoint artists discuss the interplay between modular architecture and camera collision in their [Demon's Souls production interview](https://80.lv/articles/demon-s-souls-how-to-make-a-great-remake). No visual footprint or collider position changed in this pass.

## What changed

- Existing center glyph and twelve approach markers use the existing non-emissive stencil material instead of warm lamp material or bronze. Fittings stay muted bronze and range lane boundaries remain dark iron. Floor aggregate is more neutral and matte. The decision is intended to aid contrast; these are not measured display-level claims.
- Existing materials separate pale limestone and slate-blue basalt. The two existing furnace lights stay local, with a slightly reduced radius. No new texture, model, light, shadow or rendering pass was added.
- The warning shape and its authored timing remain owned by combat, not the arena. Weather and art presets remain independent.

## Verification boundary

Compared the baseline and revised arena with actual Three.js scene construction. Sorted mesh geometry and instance matrices, shadow flags, light locations and collision radius matched. The twelve glowing markers inside the ring fell to zero. Same arena batch, instance, and triangle counts. This establishes structural cost parity, not an iPhone frame-rate claim. On-device visual acceptance: check amber cue against center markings in both cameras, including Moonlit Night, heavy fog and Ember Graphic (use shape/HUD redundancy, not color alone).
