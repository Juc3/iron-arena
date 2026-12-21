# Foundry Armory: volume, grip and effect notes

The five fictional game props needed to read as fabricated machines viewed from above or on edge, not as flat silhouettes embossed onto rectangular blanks. This pass is original digital art, not real-world weapon construction or use; dimensions in source are relative game-scene units.

| Game prop | What the visible parts explain | Local movement and feedback |
|---|---|---|
| Rivet Edge | Tapered face around a raised spine, bronze guard/collars, and a round wrapped grip; the brass fasteners connect structural layers. | A small ferrule settles through the phase; a short warm metal contact on a real hit. |
| Anvil Driver | Two octagonal pressure housings and closed return pipes around a central waist; compressed end dies remain legible in profile. | Paired dies compress and recover. Wide amber chips with a short local smoke puff and a heavier metallic sound when enabled. |
| Survey Pike | Four radial fins, tapered head spine, distinct long faceted shaft, forward and rear collars separating the wrap. | Sensor sleeve moves on the fixed spine; narrow cyan contact rather than a screen-wide trail. |
| Twin Weavers | Two mirrored rail crescents with actual cut-through space, visible crosspins and guard. | Small rail-enclosure flex, purple chips; only one damaging event per resolved attack. |
| Aegis Plate | Domed shell and stepped rim with raised lens; transverse handle supported by the two visible back rails. | Boss retracts briefly; short cool pressure ring and optional smoke when it actually lands. No guard effect. |

## References transferred to this game

- [Darksiders Genesis animation lead](https://www.unrealengine.com/developer-interviews/how-darksiders-genesis-successfully-reinvented-itself-as-a-co-op-isometric-action-game?lang=en-US) concentrates shape and animation detail in areas people can see from the actual overhead camera. We compared face, edge, and three-quarter angles and spent the detail budget on cross-sections, silhouettes, and important grip and hardware locations.
- [Blender bevel documentation](https://docs.blender.org/manual/en/latest/modeling/modifiers/generate/bevel.html) explains why a modeled bevel supplies real side/edge surfaces and normal response. The models use authored actual cross-sections, chamfered transitions and reusable indexed materials, not a bevel texture.
- [Epic’s Two Bone IK overview](https://dev.epicgames.com/documentation/en-us/unreal-engine/animation-blueprint-two-bone-ik-in-unreal-engine) separates intended hand contact from elbow guidance. The production rigs deliberately hold a cylindrical axis, put both hands on the Anvil/Pike sockets, mirror the paired grip independently, and place Aegis's hand on its transverse rear handle. Poses are stylized, load-bearing robot animation; this is not motion-capture validation.
- [Blizzard’s VFX production notes](https://news.blizzard.com/en-us/article/23746639/diablo-iv-quarterly-updatedecember-2021) connect visible effects to the actual event/payload. The two local contact lanes consume validated simulation events; hostile warnings retain their own geometry and timing. Optional synthesized chinks start only after turning on sound in the Armory.
- [W3C reduced-motion technique](https://www.w3.org/WAI/WCAG22/Techniques/client-side-script/SCR40) supports static alternatives to nonessential animation. Reduce Motion leaves the necessary strike/tell and the contact acknowledgment intact but suppresses ornamental hardware movement, smoke, and scattered chips.

## Verification

The prior geometry is retained in Git history. New weapon props use roughly 1,024–1,824 triangles each and 4–6 batches per individual prop, with no downloaded assets or extra shadow-caster passes. The pair renders both props. View comparisons used identical lights and framing for baseline and candidate at front, side and isometric. Independent CPU regression compared contact transforms, mirror parity, orientation and motion over 1,248 assigned-hand samples. The production integration suite also exercises all five families through 1,152 world grip poses, 240 archival camera samples, ten enemy attack paths, rolling, armory browsing without equipping, and attack/touch regressions. The stats and story descriptions in the Armory are separate from the damage rules. Local browser and CPU tests do not establish physical iPhone frame pacing, heat, or power use.
