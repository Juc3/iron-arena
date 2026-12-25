# Referenced Tools

This index records the tools and sources considered for Iron Arena. **Referenced does not mean installed, licensed as an asset, integrated, or approved for release.** Preserve a license and provenance record for each actual imported file. Prefer free, auditable tools, pinned upstream revisions, genuine visual/physical references and actual game-frame verification. Do not install an entire editor or introduce a second rendering engine merely because it was suggested.

Status keys: **runtime** = shipped component present in the live source; **authoring/experimental** = inspected or used in isolated production/research; **candidate** = suggested or identified, not proven part of the live runtime.

## Rendering, map building and assets

| Tool / upstream | License and project status |
|---|---|
| [Three.js](https://github.com/mrdoob/three.js) | MIT; **runtime**, vendored under `dist/vendor/`, current game uses WebGLRenderer. |
| [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) | MIT; **runtime**, vendored 0.10.1. Collision acceleration; do not assume every object has a collision mesh. |
| [postprocessing](https://github.com/pmndrs/postprocessing) | Zlib; **runtime**, vendored 6.39.6 with provenance. Preserve mobile visual and performance budgets. |
| [glTF Transform](https://github.com/donmccurdy/glTF-Transform) | MIT; **candidate** asset optimization pipeline. Check weights, normals, texture encoding and skeleton parity after optimization. |
| [meshoptimizer](https://github.com/zeux/meshoptimizer) | MIT; **runtime** decoder vendored in `dist/vendor/`. |
| [Poly Haven](https://polyhaven.com/) and [Blender add-on](https://github.com/Poly-Haven/polyhavenassets) | Library assets CC0; add-on GPL-3.0. **Candidate** asset library/authoring; no blanket claim of usage. |
| [ambientCG](https://ambientcg.com/) | CC0 material library; **candidate**. |
| [Kenney](https://kenney.nl/assets) | **Candidate** asset library; check per-pack license, commonly CC0. |
| [Poly Pizza](https://poly.pizza/) | **Candidate** asset library; check individual asset license, including CC BY attribution where applicable. |
| [threejs-architecture-effects](https://github.com/lhlGitHub/threejs-architecture-effects) | MIT per owner reference; **candidate** procedural architecture authoring, upstream repository identity independently verified. |
| [TsubuNova](https://github.com/HarukiExplorer/TsubuNova) | MIT, independently verified; **candidate** offline particle/shader editor and flipbook export workflow; no verified runtime integration. |
| [Unreal_mcp / EngineWire](https://github.com/ChiR24/Unreal_mcp) | MIT per owner reference; **candidate**, Unreal-specific, not applicable to current Three.js runtime. |
| [Tripo3D](https://www.tripo3d.ai/) | Hosted proprietary generation tool; **candidate** only, no integration or paid use approved. Free-tools constraint is active; check export/asset rights and current free availability before use. |

## Character and animation authoring

| Tool / upstream | License and project status |
|---|---|
| [Humanoit](https://github.com/azakhary/humanoit) | MIT editor; model, rig and photo-hair data have separate terms, some noncommercial. **Authoring research**, not shipped. |
| [Charbaby](https://github.com/directed-games/charbaby) | MIT code and CC0 base mesh claims; separately licensed/unresolved weights. **Authoring research**, experimental; not shipped. |
| [MPFB2](https://github.com/makehumancommunity/mpfb2) | GPLv3 Blender add-on; bundled core assets CC0 with separate policy for outputs. **Actual authoring** foundation for Marshal anatomical body. Do not automatically treat third-party community assets as CC0. |
| [Blender Rigify](https://projects.blender.org/blender/blender-addons/src/branch/main/rigify) | GPL Blender add-on; **actual offline research/authoring**, not browser library. Verify generated asset and any optional external asset rights individually. |
| [Mesh-2-Hair](https://github.com/vibegameengine/mesh-2-hair) | Core MIT and full-editor GPL-only component; **authoring research**, not runtime. Isolate groom exports instead of requiring a WebGPU migration. |
| [GarmentCode](https://github.com/maria-korosteleva/GarmentCode) | MIT pattern generator; separate NVIDIA Warp simulator restrictions include noncommercial use. **Authoring research**, not runtime and no restricted simulator/model data shipping. |
| [Handcraft](https://github.com/kevintngo/handcraft) | MIT; **actual reference/research**, 64 actions, 60 Hz, source bone names checked; pinned example revision `af2c578e6489afe88bf5dcc092a5da5cac11be68`. Source-axis and final garment/glove clearance must still be audited. |
| [HOLD human motion capture](https://github.com/rai-opensource/hold) | CC BY 4.0; **actual isolated upper-body reference**, RAI Institute and Boston Dynamics, pinned `f80b04d384d4ec8922c88deada878c88597a3cf9`. Ordinary box lift/carry is not captured dual-relic combat. No raw capture needed. |
| [CMU motion capture](https://mocap.cs.cmu.edu/) | Original dataset terms permit copying, modifying, redistribution and product use, forbid direct sale of source data even converted. **Actual derived locomotion inputs**; see SOURCE-NOTICES.md for credit, source selection and boundaries. |
| [100STYLE](https://www.ianxmason.com/100style/) | CC BY 4.0; **actual derived motion reference**; credit The 100STYLE Dataset — Ian Mason and disclose transformations. |
| [Valve SteamVR Unity Plugin](https://github.com/ValveSoftware/steamvr_unity_plugin) | BSD-3-Clause, pinned `056c82369d78f253af8cefcae9b289efd69bd960`; **actual isolated native glove research**, fitted derivative requires notice. Not the default current live rig. |
| [MeshGrip](https://github.com/khelevaster-ship-it/MeshGrip) | MIT, pinned `401c20fd649e242a570964262d6354ca03c5c8cd`; **actual isolated research**. Do not redistribute third-party test fixture meshes. |
| [ContactPose](https://github.com/facebookresearch/ContactPose#licensing) | MIT code/data except individual 3D object meshes separately licensed. **Actual numerical-reference research**; no source object models imported. |
| [FUZE Hands 3D Pack](https://teamfuze.itch.io/hands-3d-pack) | Creator-specific license permits project use and modification, restricts asset redistribution; **reference-only**. No source mesh, textures, or redistributable derivatives in Git. |

## Additional graphics/animation suggestions

These were offered as alternatives or inspiration; none is confirmed as a dependency of the current game. These licenses identify repository code, not third-party assets or examples. Recheck the actual current LICENSE or pinned version before adopting.

| Tool | Code license / relevance |
|---|---|
| [OGL](https://github.com/oframe/ogl) | MIT; lightweight WebGL/shaders. |
| [Matter.js](https://github.com/liabru/matter-js) | MIT; 2D rigid body dynamics, not Three.js 3D collision replacement. |
| [GSAP](https://github.com/greensock/GSAP) | GSAP-specific standard license; verify current terms; UI/timeline animation. |
| [p5.js](https://github.com/processing/p5.js) | LGPL-2.1; creative coding/particles, not the existing renderer. |
| [Rough.js](https://github.com/rough-stuff/rough) | MIT; sketch-like vector UI and concept visualization. |
| [anime.js](https://github.com/juliangarnier/anime) | MIT; UI animation/timelines. |
| [PixiJS](https://github.com/pixijs/pixijs) | MIT; 2D rendering, not a 3D engine replacement. |
| [D3](https://github.com/d3/d3) | ISC; audit visualization/data graphs. |
| [Zdog](https://github.com/metafizzy/zdog) | MIT; pseudo-3D vector art. |
| [Paper.js](https://github.com/paperjs/paper.js) | MIT; vector art and paths. |
| [Two.js](https://github.com/jonobr1/two.js) | MIT; 2D vector rendering. |

## Reference-first implementation resources

- [BlueprintBin](https://blueprintbin.com/) / [public catalog](https://github.com/portons/blueprintbin), pinned `c508090edd49a0f1f3d0c41f4004e88f17a218a0`: code MIT, guides and packs CC BY 4.0; source dependencies retain their licenses. **Actual read-only research**: standard JSON-RPC read catalog confirmed; not a global MCP installation. Always read actual pinned upstream implementation; generated summaries do not establish correctness.
- [ozz-animation](https://github.com/guillaumeblanc/ozz-animation), MIT, pinned `744eb9d99f606eda849acb0b1204f7a3dc20bca1`: IK soft reach/offset aim reference.
- [animaJS](https://github.com/maxliebscher/animaJS), MIT, pinned `5ae1bd4d90db70226067cb201e1b4468a5787ac9`: stance anchoring reference; insect joint stretching must not be blindly copied to humans.
- [FireyJS](https://github.com/maxliebscher/FireyJS), MIT, pinned `8bccc280a059d9cf8678e7ff6070957ed960b94d`: potential fire VFX reference only.
- [blender-skills](https://github.com/EL4CTEO/blender-skills), MIT, pinned `1c54784c5d8fa96e542fa0d570c0db1124cf7073`: camera framing quality-assurance reference.
- [Motion-Matching](https://github.com/orangeduck/Motion-Matching), pinned `57b7250e0d34a4e456a34d47e24c2f05fdcc711e`: reference only, separately review code, datasets and weights before reuse.

Do not treat this list as a mandatory install checklist. Start with the current shipped runtime and `CODEX-HANDOFF.md`, audit existing implementation, choose the smallest warranted improvement, run source-level and actual visual/device checks, and only then promote candidates. Unconfirmed asset licenses, URLs and dependencies stay out of the build until verified.
