# Marshal anatomy remake — separate Blender study

## Why V4 failed
The domed shoulder caps, thick concentric lames, equal-width tubular limb guards, spherical knees, and bulb-like foot profiles produced an inflated silhouette unrelated to the human in the approved concept. A material or subdivision tweak cannot repair that. V4 body geometry was discarded; prior head and regalia art were preserved only for identity continuity.

## Source audit
* Approved first-party character art: `concept.png`; used solely for original visual direction, not projected photographic plate textures in the final body.
* Official Elden Ring character visuals, Vagabond and Knight: https://en.bandainamcoent.eu/elden-ring/elden-ring/characters/vagabond and https://en.bandainamcoent.eu/elden-ring/elden-ring/characters/idus-knight
* Blizzard official Diablo IV material/armor art: https://news.blizzard.com/en-us/article/23665024/diablo-iv-quarterly-updatejune-2021
* Official Path of Exile 2 class/art direction: https://pathofexile2.com/en/early-access
* Blender mesh bevel/weighted normals documentation: https://docs.blender.org/manual/en/latest/modeling/modifiers/generate/bevel.html
* MakeHuman MPFB CC0 anatomical base mesh: https://raw.githubusercontent.com/makehumancommunity/mpfb2/master/src/mpfb/data/3dobjs/base.obj — actual human body surface fitted to original skeleton in torso, thigh, calf, hand and foot; helper groups, source head, and unrelated geometry were excluded. Exact downloaded source and license are under body-assets. The source asset's header identifies its CC0 release in September 2020. No copyrighted game model was fetched.

## Implementation
* Original independently authored form-fitting plate geometry, distinct shell depth and central forged crests. Shoulder shells flare angularly, leaving articulated underarms and draped mail. No former dome/cylindrical shell copied.
* Single dominant breastplate with 81 mm sculpted protrusion, tapered sculpted waist, connected oblique rib panels. Physical subtle inlaid heraldic feather relief; most uniform rim accents disabled. 
* Separate couters, vambraces, pointed tassets, sculpted poleyns, irregularly tapered greaves and fully enclosed boot/sabatons; fitted human hand under gauntlet. 
* Real model-dependent geometry detail and PBR material maps, not a warped screenshot, not polygon inflation.
* Blender editable source retained as individual parts; export consolidates rigid segment/material batches. Existing 15-bone articulated preview skeleton was fitted to adjusted shoulder/elbow/wrist/hip/knee/ankle points.

## Verification limits
Desktop CPU-rendered Blender studio previews and rest-pose topology/export checks only. Gameplay animation retarget, locomotion/attack clipping, actual WebGL and physical iPhone performance are separate unresolved gates. The original live build is not changed. No claim of a perfect 1:1 match, commercial-quality character scan, actual rig deformation validation, or physical performance guarantee.

## Final correction from independent visual review
An earlier integrated export revealed the actual anatomy liner protruding into lower cuirass and a rounded leather toe that still read as bubble-shoe. Rejected. The final fitted layer was narrowed and redressed; closed ten-section sculpted steel footwear fully encloses toes and side faces, with thin flat sole, tapered toe, separate ankle transition and no former enlarged leather foot shell. Final body-only front, side and hero renders show these changes. Final exporter JSON and exact SHA256 in `glb-audit.json`. Lowest source mesh point now +2.05 mm, not below ground.

## Exact final WebKit QA

Independent actual 390×844 native WebKit review of final GLB passed all seven cameras, 15 controls, touch orbit/pinch, zoom/reset and compare/moonlight. 337,156 triangles; 115 browser mesh primitives; 33 materials; all 43 images hydrated, correct map color spaces, zero WebGL errors. 123 draw calls. Same graphics and stage as V4, 16/19 runtime files unchanged. Width 0.984768m to 0.891670m (−9.45%) while height unchanged within 0.1%. Final source floor +2.05mm; renderer normalizes to floor. No exposed brown toe or waist liner clipping visible in final matching captures. Remaining simplifications include exposed brown fingers, comparatively flat plate ornament, and less complex shoulder joins than concept. No 1:1, combat retarget, or physical iPhone claim. The body geometry is replaced, old head and regalia identity intentionally preserved. Exact model reconstruction and split browser runtime verify all 472 buffer views.

