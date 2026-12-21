# 0.0.2 · animation staging research

This applies the saved [Foundry combat research](foundry-combat-design.md) to original fictional game props and rig motion; no reference assets, real techniques, or move animations are imported.

| Reference | What we used |
| --- | --- |
| [Bandai Namco: Elden Ring combat guide](https://www.bandainamcoent.com/news/elden-ring-introduction-part-4-combat-guide) | Visibly commit a move and give the recovery its own shape. Shared simulation events, not a sampled display frame, determine when a hit can happen. |
| [Monster Hunter Wilds developer interview, Xbox Wire](https://news.xbox.com/en-us/2025/02/28/monster-hunter-wilds-tips-from-developers/) | Each selection should change what the player feels without requiring a new input grammar. Separate silhouettes and rhythms, using one Attack button. |
| [Epic: First Person Rendering](https://dev.epicgames.com/documentation/en-us/unreal-engine/first-person-rendering) | A first-person viewmodel is a distinct presentation. We keep camera-space hands separate, disable their shadow casting, scale composition for narrow portrait framing and share timing with the third-person model. This is not Unreal's pipeline. |

## Five styles

- **Rivet Edge:** asymmetric single-hand silhouette; clearly winds beside the body, then crosses.
- **Anvil Driver:** larger high-to-low beat and a visible two-point support posture; opposite hand follows a second grip.
- **Survey Pike:** extends and returns along a legible narrow path rather than making another wide sweep; support hand contacts lower portion.
- **Twin Weavers:** two mirrored sockets and a trailing off-side presentation separate the pair from the single-hand tool.
- **Aegis Plate:** forearm-mounted broad plate moves forward and returns, kept below the center aim lane in first person. Its appearance alone does not imply the character is blocking.

The phase curve blends rest → anticipation → active peak → follow-through → rest. IK keeps the world-model hand attached, rather than interpolating the mesh independently. Upper-body poses are layered after existing gait and idle; head partially counters torso yaw so turning the chassis does not unnecessarily pull the head off target. Props duck away during rolls. The first-person component has no independent camera swing or aim lock, and reduced motion suppresses ambient prop sway. Browser layout still needs visual review in landscape and portrait and true iPhone performance needs on-device measurement.
