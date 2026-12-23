# Effects reference revisit — 0.0.2

**Status:** Iteration underway, December 23, 2026. Existing builds and main runtime remain unchanged.

## Why revisit

Direct visual analysis of all 114 frames of the privately supplied effects reel confirmed the prior build was still too thin. The reference establishes color-rich silhouettes with bright cores, secondary colored bodies, dark wisps, irregular fragments and timed dissipation rather than plain glowing lines. Raw reference frames and footage are not included in this public repository.

Reference peak local bounding-box fill (illustrative, not a gameplay parity target): electrical field 62%, ice fan 57%, fire burst 69%, flame plume 81%, shield 76%, crescent 73%. The background and framing differ from gameplay, so these ratios are not direct equivalence measures.

## Acceptance

- Ice: varied, tilted broad translucent/opaque shards plus scattering fragments and irregular base; reject repeated upright skinny towers.
- Electrical sparks: broader violet-blue filament clusters and plasma: avoid white needles and glowing dots alone.
- Halo: layered orange/red flame mantle, hot core, smoke and ember decay rather than white rails.
- Waltz: distinct tapered, offset warm crescent bands following the existing attack motion, not disconnected noodles or a solid gold puddle.
- Shell: one readable transparent blue cell-patterned volume, not stacked rings.
- Weapon contacts: distinct compact flashes, debris and fade-out, no world-space damage change.
- Compare matched early/peak/late gameplay phases at native phone viewport, same camera and gameplay state, in bright and dark lighting. Keep Reduce Motion useful and never imply physical iPhone performance from software-rendered WebKit.

## Independent research

- [Blizzard: Diablo IV VFX update](https://news.blizzard.com/en-us/article/23746639/diablo-iv-quarterly-updatedecember-2021): treatment of intensity, color, density and readability across environments rather than scaling everything uniformly.
- [Epic: Niagara Flipbook Baker](https://dev.epicgames.com/documentation/unreal-engine/niagara-flipbook-baker-quick-start-guide-in-unreal-engine): layered animated cards as an alternative to expensive real-time volumetric simulation.
- [Three.js Material](https://threejs.org/docs/pages/Material.html): transparency, depth writes and custom shader cache considerations.

Only original effect art and code are included. Keep combat authority, cooldowns, timing, contact areas, input and arena untouched.
