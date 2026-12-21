# Iron Arena: isometric field notes

Completed the 30-minute specialist research window (05:52:22–06:22:23 UTC on 2026-12-21) with camera, combat and spell passes, source checks, and simulated fixtures. The shipped changes are camera direction, direct target selection, and the red ground marker. The [separate Armory update](weapon-art-depth-002.md) also added rebuilt weapons and grips, records, moving parts and local impact feedback. The rest is an evidence-backed next-step plan, not a list of announced features.

- [Camera, readable selection, and phone ergonomics](isometric-camera-002.md)
- [Room and encounter prototypes](isometric-rooms-002.md)
- [Weapon timings, enemy tells, and readable contacts](isometric-weapons-002.md)
- [Fictional Protocols: magic without a second combat system](isometric-magic-002.md)
- [Independent comparisons and decision gates](isometric-followup-002.md)
- [Protocol test and replay specification](isometric-protocol-qa-002.md)
- [Late pressure-check: camera, hit feedback, and spell costs](isometric-pressure-check-002.md)
- [Physical iPhone checklist and camera acceptance gates](isometric-phone-checklist-002.md)

## Order I'd prototype

1. **Clear the active duel's view on a small phone.** The duplicate bottom objective can cover the actual dangerous floor, even in landscape depending on wrapping. Start with Prism Sweep, Slag Stamp and Guide Rail. Keep the top move/escape notice, red selection ring and original Practice directions. Keep the existing tap framing for now; naïve camera easing made rapid second taps miss in synthetic multi-target cases.
2. **Teach one weapon decision before adding attack variants.** A safe Calibration Annex can teach tap and dodge, then run a repeatable Survey Pike versus Guide Rail drill to teach reach and sidestepping. Anvil should visibly ask for a longer opening. Keep hit audio/effects tied to confirmed simulation contact and hold damage values until a device playtest demonstrates a real issue.
3. **Introduce magic one control at a time.** A self-centered harmless Cast is the simplest safe-room exercise. Compare it directly with an otherwise identical target-centered exercise on iPhone. If target anchoring is understandable, try Flux Pin as the first live-duel prototype: one optional melee-follow-up mark, no extra damage or new cast-on-tap behavior. Start with a 5m cap and compare 4.4s to a shorter mark before any spell tree or new enemy AI.

Physical iPhone verification remains required. Projected geometry, CPU simulation and browser loading are different evidence. None establishes thermal performance, touch comfort or a player success rate.

## Work log

- **05:52–06:00 UTC:** Parallel primary-source study; fixed-screen movement, pointer cancellation, fictional combat tempo and a one-slot spell pilot. Ran simulated phone projections, checked authored weapon and enemy timings, and tested the direct-lock path.
- **06:00–06:03 UTC:** Cross-reviewed the red ring against the actual Lantern Ray arena threat and narrowed its radius below the inner warning boundary. Published an interim reference index. More research and synthesis were still in progress at this checkpoint.

- **06:03–06:04 and 06:09–06:11 UTC:** Cross-checked zoom hysteresis, combat timing/edge sensitivity and spell anchor vs. economy in actual project fixtures with explicit limits. Published the additional checkpoint; research was still in progress.

- **06:13–06:22:23 UTC:** Pressure-tested narrow portrait/landscape HUD masking and fast retargeting, reran phase sampling from production data, and compared actual dodge-follow-up cases for the spell hypothesis. No spell, new moves, camera smoothing, or experimental HUD changes were released.
