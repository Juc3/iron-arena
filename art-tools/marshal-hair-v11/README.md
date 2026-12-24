# Marshal V11 R8/V9 layered hair review

Selected incremental neutral candidate following eight scalp and nine facial iterations. No change to the playable Iron Arena or the approved V8 armor. V10 face/eye geometry and textures exactly retained (nine primitives' vertex attributes/index byte arrays and encoded skin textures); all 53 joint binds and hierarchy exact. 175,828 total triangles, 54,374 groom triangles vs 235,276 (76.9% decrease). Six groom primitives: five MASK / anisotropic with valid UV/tangent spaces and one opaque edge fringe. The R4 browser exposed bare rear scalp pockets and nearly vanishing facial hair. R8 rear coverage/targeted crown compression and V9 atlas MIP pigment dilation were separately verified in real WebKit, where facial hair became visible. Some stylized card layering/darker taupe browser beard and tiny rear pinholes remain. No exact photo match claimed.

Editable native master: 123 editable guides, 29,656 native scalp/facial curves; maximum measured root gap 35.30 micrometers, none inside scalp. Native Curves are a bind-pose authoring source, not directly exported hair shader/animation. Separate game GLB derivative and Blender source below. All selected render stills are actual Blender or WebKit, not concept/generated art.

Exact assets: reconstruct with `python reconstruct.py`.
- native authoring `marshal-native-v11-v3-complete.blend` SHA-256 2bb6280d78be52a5a8fd7c71f4c594274fa4a184c37b0b9d24ef1dfe62601e49
- runtime authoring `cards-native-r8-facial-v9.blend` SHA-256 1ff1d1dd6768279dd92f9ffdeba6d23a588f5ee4378d2b372a1b0ba70014a91d
- exact frozen review `cards-native-r8-facial-v9-frozen.glb` SHA-256 e863a444e955a592db9c195de28caaad602c457607d9a809959e58c5dfc5b54b

Independent tests: 10 synthetic pose checks, 317,640 alpha-covered centroid samples; all eyes zero. Eight poses zero groom-collar and deep head samples. Extreme chin-down and right tilt remain blocked for gameplay (chin-down: 125 alpha-confirmed beard-collar pairs; also underlying head intersects collar, 520 raw pairs; right tilt: 10 alpha-confirmed scalp-collar pairs). No physical iPhone frame rate/thermal claim. Game Ink & Brass skinned alpha silhouette integration gate still required. See source/audit/REVIEW.md and INTEGRATION-NOT-YET.md. Review neutral geometry only: no gameplay merge/publish.

Source scripts assume earlier V10 worktree and local directory names; Blender files packed and reconstructed exact. The donor provenance is recorded in previous branch lab/marshal-head-rebuild. No new third-party models or add-ons imported; original groom and textures produced from research.
