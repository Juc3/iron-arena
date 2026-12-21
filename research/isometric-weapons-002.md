# Isometric Foundry: weapon and enemy moves

Research, not a new move pack. This pass preserves the five fictional weapon families and ten authored machine attacks. The main release corrects unlocked aim and ensures the displayed committed swing keeps the bearing that determines contact.

## Reference findings

- [Elden Ring publisher combat guide](https://www.bandainamcoent.com/es_mx/news/elden-ring-introduction-part-4-combat-guide): risky commitment, recovery openings and limited input queueing reward anticipation. Foundry already has a 120 ms late one-slot buffer; do not add a long chain or reset.
- [Moon Studios' Wicked interview](https://blog.playstation.com/?p=389790): stamina gives short movesets decision depth; Focus adds a separate choice. [Wicked Early Access Patch 2](https://forum.norestforthewicked.com/t/patch-notes-early-access-patch-2/12039) sharpened piercing cues and reduced heavy shake; its [later balance notes](https://forum.norestforthewicked.com/t/no-rest-for-the-wicked-together-update-patch-notes-sneak-peak/21726) made specific multi-hit Focus adjustments. Design one contact/resource event, not a return per hit tick.
- [Darksiders Genesis team](https://www.unrealengine.com/developer-interviews/how-darksiders-genesis-successfully-reinvented-itself-as-a-co-op-isometric-action-game?lang=en-US): the camera move justified exaggerating key silhouettes and investing detail in readable upper bodies, not merely adding particles. Foundry's ten machine motions should clearly present lifted masts, widening limbs, spreading wings, rising bodies or a rail charge from above.
- [Hades Nighty Night](https://www.supergiantgames.com/blog/hades-the-nighty-night-update-patch-notes/) added one frame of Dash invulnerability to align with movement, reduced effect coverage and improved visual match to the Stygian Blade Arthur Aspect hitbox. [High Speed](https://www.supergiantgames.com/blog/hades-the-high-speed-update-patch-notes/) fixed a particular spear-start dash-cancel animation. Neither source constitutes a transferable cancel calendar. In [Hades II](https://www.supergiantgames.com/blog/hades2-unseen-update/), variants deepen recognizable base weapons rather than making the player learn everything at once.
- [Acid Nerve's Death's Door designer](https://blog.playstation.com/2021/10/27/deaths-door-spreads-its-wings-on-ps4-and-ps5-november-23/) distinguished charge, ready and release visually and with feedback. Keep critical states readable with sound off or unavailable.
- [Blizzard's Diablo IV technical VFX account](https://news.blizzard.com/en-us/article/23746639/diablo-iv-quarterly-updatedecember-2021) aligns damage payload and perceived shape across frames, and puts gameplay information above strict lighting realism. [Riot's clarity principles](https://www.leagueoflegends.com/en-us/news/dev/clarity-in-league/) corroborate a deliberate hierarchy of visuals.
- [V Rising 1.1](https://blog.stunlock.com/v-rising-1-1-patch-notes/) adjusted specific short cast and cancel windows rather than retiming all attacks at once. Test changes one to three simulation ticks at a time before broad tuning.
- [NieR motion/design notes](https://www.platinumgames.com/official-blog/article/8997), [Bayonetta anticipation](https://www.platinumgames.com/official-blog/article/1349), and [Death's Door](https://blog.playstation.com/2021/10/27/deaths-door-spreads-its-wings-on-ps4-and-ps5-november-23/) agree on committing fast readability, not necessarily fast damage. [Playdigious Dead Cells port postmortem](https://www.gamedeveloper.com/design/porting-i-dead-cells-i-to-mobile-an-in-depth-breakdown) also found losses in precision with overloaded gestures. Do not make a target tap an attack.

## Current Foundry roles

| Weapon | First contact / full cycle (s) | Reach (m) / reserve / damage | Readable promise |
|---|---:|---:|---|
| Rivet Edge | .327 / .740 | 2.13 / 15 / 25 | Reliable one-handed arc |
| Anvil Driver | .681 / 1.340 | 2.28 / 30 / 45 | Raised head and slow, committed punish |
| Survey Pike | .458 / .930 | 3.24 / 20 / 29 | Long narrow lane, can miss laterally |
| Twin Weavers | .270 / .690 | 1.66 / 12 / 20 | Close, efficient, two arms but one damaging contact |
| Aegis Plate | .425 / .890 | 1.83 / 19 / 30 | Short shove; no guard mechanic |

Derived from current source, not phone tests. Actual 60 Hz first-contact/ready ticks: 20/45, 41/81, 28/56, 17/42, 26/54 respectively. Static max launches from 100 reserve while holding back one 25-point dodge and ignoring recharge: 5/2/3/6/3. Near-equal theoretical raw damage rate is not reason to normalize or buff before testing spacing, opening length, and missed contact.

| Machine | Tells and suggested decisions |
|---|---|
| Bell Rook | Bell Clapper narrow lift/drop: leave the front. Bell Skirt wide swing: leave the arc. |
| Kilnback | Slag Stamp rising full disc: back out. Kiln Fan open vents/front sector: go sideways. |
| Loomstalker | Shuttle Shear's spread arms: leave close paired envelope. Spindle Line's retracted piston: step off the lane. |
| Trunnion | Guide Rail's long capped lane: cross the line. Track Spade's close compressive wedge: escape the side. |
| Lantern Ray | Prism Sweep has a legitimate inner safe gap outside the hull; get inside only if already close, otherwise leave the sector. Lens Fold is a short closing wedge. |

## Calculation and controlled experiments

A deterministic source calculation compared all 50 weapon/move timing combinations. Full animation recovery lengths in move order above were 28, 31, 40, 38, 29, 30, 36, 39, 35, 24 ticks. If stationary and already in attack range at recovery start, Anvil cannot land before any visible recovery ends, whereas only Rivet and Twins land before Lens Fold recovery ends. The actual AI also has a later cooldown before the next tell, and can reposition. Do not present these as guaranteed openings.

A separate stationary-machine route fixture swept 320 center/edge scenarios with .4s reaction and .75 analog, using the real motion and hit math. 288 had a simple walk route; for the other 32, the edge placements of Kiln Fan/Prism Sweep accounted for missing walk paths in this model. Keep the move-deferral check and note that an already-committed player or a moving machine changes the result. Teach Ray's inside gap only from nearby; the inward test passed from ≤3.10m on that response/analog fixture, not at 3.30m.

**Next safe test:** Bell Rook and Survey Pike first, with one clearer startup pose and a geometric lane border; same timings, camera and damage. Compare 320 portrait, 390 portrait and landscape; clear, dark, and fog scenes; muted, grayscale, and Reduce Motion. Then try a small Anvil-specific hit compression using only the verified contact event, not global slowdown. Stop before new moves if players cannot identify an escape route from one or two examples. An uninterrupted cue must not exist for only one rendered frame.

**Lock vs danger:** the shipped red ring is a thin, hollow selection indicator under the target and pulse-free with Reduce Motion. Enemy warnings remain filled, directional, named shapes. Lantern Ray's first lock-ring outline intersected Prism Sweep's true 1.55m inner warning radius; the revised ring's outer edge is ~1.496m and the selection draws below the hostile stencil. Verify in a real phone screenshot before expanding other floor cues. No hit geometry changed. Microsoft [XAG 103](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/103) supports redundant visual organization; [Three.js wide-line docs](https://threejs.org/docs/pages/LineMaterial.html) are a future option when the current one-pixel line is hard to see, not a new dependency decision.

**Useful future axis:** let each weapon own a recovery choice (early hit, safe distance, stronger single impact or planned low-reserve follow-up), not a generic frenzy meter. Compare a single alternate at a time against the existing bench. No play test, updated weapon math, or shipped new move pack is claimed here.

A projected-geometry check of 5 hero weapons × 4 phases × 16 headings × 2 phone framings (640 combinations) adds one implementation priority. At nominal 390×844 near-duel zoom, Aegis silhouette extended fewer than 2 CSS px beyond the robot's convex hull in 2/16 late windups and 1/16 first-contact poses; Rivet was 2/16 in each. Anvil was at least 11.8 px beyond the hull in every sampled late windup, so extra flash is a lower priority for it. This does not measure material contrast, recognition or visibility through intervening geometry. Try a quiet shoulder-side cue for Aegis and a short directional stroke for Rivet before adding generic motion passes.

Replayable next drills: Bell Clapper + Rivet to read front-only danger and sidestep; Guide Rail + Survey to read lane edges and answer from a stand-off range; Slag Stamp + Anvil to wait for one long opportunity; Lens Fold to compare Twins' short punish with Aegis's more committed shove; Prism Sweep with separate near-gap and outside-arc demonstrations. Force one named move in debug practice, not in normal AI.
