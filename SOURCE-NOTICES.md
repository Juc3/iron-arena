# Source and third-party notices — animation handoff

This is a provenance note for the scoped target-specific Ironroot runtime and its separately labeled experiments, not a blanket relic/model license. Only redistribute project assets for which the owner and applicable third-party terms allow the intended distribution. Keep each vendored dependency's original license notice.

## Human motion

- **The 100STYLE Dataset – Ian Mason**, creator site https://www.ianxmason.com/100style/ ; publication DOI 10.1145/3522618 (Ian Mason, Sebastian Starke, Taku Komura, 2022); CC BY 4.0 https://creativecommons.org/licenses/by/4.0/. The source creator explicitly requests this credit for creative/commercial work. Motions are trimmed, measured, normalized, retargeted and adapted to the project target, not untouched source clips. Original source capture files are not part of this handoff.
- **CMU Graphics Lab Motion Capture Database**, https://mocap.cs.cmu.edu/ and https://mocap.cs.cmu.edu/faqs.php. The official database describes broad research and product use; it prohibits direct resale, including converted format. Its FAQ permits copying, modifying and redistributing without permission. These project-specific animations/curves are integrated, retargeted work, not a standalone dataset or resale. Credit CMU Graphics Lab Motion Capture Database; supported by NSF grant EIA-0196217. References include the measured CMU143_03 start and CMU143_02 stop used by the game's natural acceleration/braking curves; other actual source clips are recorded in the project's retained internal research. Raw ASF/AMC/BVH captures and mirror downloads are excluded. CMU source terms were checked against official indexed text; the direct landing request did not resolve during this handoff.

The original C559 character asset is the exact existing project target model; this handoff does not create a new third-party model license. Its main runtime data is game-fitted motion, not a copy of the full original captured skeleton dataset.

## Native texture-sharing experiment (not live)

Actual native glove and hand pose reference from Valve's SteamVR Unity Plugin, pinned commit `056c82369d78f253af8cefcae9b289efd69bd960`.

- Source repository: https://github.com/ValveSoftware/steamvr_unity_plugin/tree/056c82369d78f253af8cefcae9b289efd69bd960
- Pinned BSD-3-Clause license: https://raw.githubusercontent.com/ValveSoftware/steamvr_unity_plugin/056c82369d78f253af8cefcae9b289efd69bd960/LICENSE

Valve Corporation copyright and all reserved rights; preserve the original complete copyright, license and disclaimer, including the binary redistribution conditions and no-endorsement restriction, whenever distributing the compiled/native glove assets or source based on Valve's work. The isolated target adaptation modifies local wrist fit, pose matrix transfer and materials. The experimental patch itself does not redistribute raw Valve FBX files. The exact original full notice and disclaimer from the pinned repository should accompany any native asset if later included. No OpenXR asset is substituted into the native Valve target.

## Existing project dependencies and map assets

Retain the existing vendor license files for Three.js, Meshoptimizer, three-mesh-bvh and postprocessing, and project-specific provenance for previously shipped map/media/assets. Existing Ironroot architecture references are principles from the MIT-licensed threejs-architecture-effects project, original TsubuNova atmosphere export, and CC0 Poly Haven texture resources; do not infer that all resources from these sources are automatically safe to redistribute. The current live delta changes no map geometry or licensed map art. Preserve credit and notices already present in the repository.

The project uses additional visual, animation and anatomy references internally. Some materials have usage or redistribution limits. Do not treat research-only references, screenshots, raw captures, or examples as ship-ready assets. This patch/research handoff excludes them.
