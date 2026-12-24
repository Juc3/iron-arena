# Marshal body rebuild — reference gates

The owner rejected V4's inflated mannequin/bubble-like body despite improved lighting. Do not reuse V4 body geometry. Aim for a fitted, lean, realistically proportioned human knight silhouette before surface polish. Preserve the approved concept, head identity, and historian's sash, grimoire and cape; refit regalia against the new torso without forcing legacy shapes. Current live game remains unchanged.

## Primary references
- [Elden Ring Vagabond](https://en.bandainamcoent.eu/elden-ring/elden-ring/characters/vagabond) and [Idus Knight](https://en.bandainamcoent.eu/elden-ring/elden-ring/characters/idus-knight): angular form-fitting lames, narrow elbows, joint fabric, asymmetry and long-legged silhouette.
- [Diablo IV developer character art](https://news.blizzard.com/en-us/article/23665024/diablo-iv-quarterly-updatejune-2021): realistic material response and close-detail character construction.
- [Path of Exile 2 class art](https://pathofexile2.com/en/early-access): fitted armor and cloth/exposed silhouette.
- [No Rest for the Wicked official page](https://store.steampowered.com/app/1371980/No_Rest_for_the_Wicked/): top-down readability and coherent proportions.
- [MakeHuman MPFB core assets license](https://github.com/makehumancommunity/mpfb2/blob/master/LICENSE.md) and [license FAQ](https://static.makehumancommunity.org/mpfb/faq/can_i_sell_models.html): CC0 base mesh; CPU-compatible body anatomy reference. No model inference GPU available.

## Acceptance gates
1. Start from believable narrow human body under fitted armor; target ~7.5–8 heads high, shoulder span ~.31 total height, natural taper waist ~.17–.19H, knee ~.31H, proper feet/toes and hand/finger proportions.
2. Reject domed shoulders, circular limb shells, floating geometry and generic spherical joints. Angular layered plate with sculpted ridge and actual wall thickness, pointed closed boots, visible elbow/knee flex areas and cloth layer.
3. Match approved art shape, especially asymmetrical breastplate, pauldrons, overlapping tassets and greave central ridge, rather than relying on photo projections, gold outlines, or triangle counts.
4. Compare actual front/side/rear/hero/isometric renders. Reject action-figure proportions until silhouette holds at game camera size. Real WebGL review before any delivery. No physical phone/combat motion claims until measured.

Status: body replacement candidate delivered as a private revision of the character viewer. Live gameplay remains unchanged.


## Final validation



Independent actual 390×844 native WebKit review of final GLB passed all seven cameras, 15 controls, touch orbit/pinch, zoom/reset and compare/moonlight. 337,156 triangles; 115 browser mesh primitives; 33 materials; all 43 images hydrated, correct map color spaces, zero WebGL errors. 123 draw calls. Same graphics and stage as V4, 16/19 runtime files unchanged. Width 0.984768m to 0.891670m (−9.45%) while height unchanged within 0.1%. Final source floor +2.05mm; renderer normalizes to floor. No exposed brown toe or waist liner clipping visible in final matching captures. Remaining simplifications include exposed brown fingers, comparatively flat plate ornament, and less complex shoulder joins than concept. No 1:1, combat retarget, or physical iPhone claim. The body geometry is replaced, old head and regalia identity intentionally preserved. Exact model reconstruction and split browser runtime verify all 472 buffer views.


- [Actual before/after evidence](../art-tools/marshal/body-redo-comparison.jpg)
- [Complete new body notes](../art-tools/marshal/BODY-REDO-NOTES.md)
- [Exact browser QA](../art-tools/marshal/integration/body-redo-browser-qa.json)
