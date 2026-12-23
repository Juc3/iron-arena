# Asset and tempo study — 0.0.2 test

## Source review and choices

- [Three.js GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html): keep the existing glTF scene nodes and valid material/geometry bindings; new compressed assets would need tested decoder dependencies.
- [Blender MCP](https://github.com/ahujasid/mcp-for-blender): Blender is appropriate for original, named and exportable articulated geometry. Existing deterministic Blender Python exporters already provide reproducible control, so no extra MCP plug-in was required.
- [TRELLIS](https://github.com/microsoft/TRELLIS) describes CUDA/NVIDIA requirements; [Hunyuan3D-2](https://github.com/Tencent-Hunyuan/Hunyuan3D-2) is an image-to-asset generator. Neither supplies this game's existing multi-part pivots, proven carry contacts or animation constraints. No compatible NVIDIA device was detected, so no model inference or external game mesh was imported.
- [Godot iOS export](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_ios.html) requires macOS and Xcode. Retain the existing Three.js browser build for iPhone play straight from a link.

## Measured comparison

| Item | Prior | New |
| --- | ---: | ---: |
| Standard roster triangles | 131,840 | 144,440 |
| Ultra roster triangles | 263,680 | 288,880 |
| Standard roster transfer bytes | 6,041,520 | 6,638,296 |
| Ultra roster transfer bytes | 10,034,636 | 11,014,632 |
| Roster primitive slots | 211 | 212 |
| Arena main triangles | 43,160 | 49,832 |
| Arena batches | 38 | 38 |
| Arena shadow triangles | 26,300 | 26,300 |

Praetor was refined again after matched studio review: a recessed split visor, layered chest, mechanical respirator and shoulder accents better differentiate material panels. All 107 named non-mesh node transforms and six rest-space bounds are unchanged. Shared armor maps now total 480,961 bytes. Detailed art is original Blender/procedural work; no third-party game models.

In mocked-renderer integration, one second of held movement covers 2.59 m at 100%, 3.02 m at 115%, and 3.30 m at 125%. Fixed step, attack distance, costs and drill timing are preserved; the default runs game simulation faster rather than increasing renderer work. Faster telegraphs must still be evaluated on a real phone.

Full npm test passed, including roster/Ultra, touch and zoom, cold dodge, all original weapon clearance and contact, ready carry, weapon/rig and whole-scene cel-style checks. Actual desktop preview reached the isometric arena. Desktop browser and offline renders do not measure iPhone frame pacing. No public deployment or version change.
