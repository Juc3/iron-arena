# Character production probe reproduction (research only)

These are isolated technical probes from the 20-minute character production study. They must NOT replace the playable hero or be presented as finished artwork. No third-party code is installed by these scripts. All outputs are created alongside the scripts. Source data must be fetched separately from public CC0 upstream; no external input is sent anywhere. Only approved original/licensed character references are appropriate for the eventual game.

Run on Blender 4.3.2 and Node.js (tested Node 24 with repo-pinned Three.js r180 in dist/vendor). Scripts assume this directory is research/character-production-probes. The actual production game is not modified.

Fetch these three exact upstream MPFB2 data files into this directory:
- base.obj: https://raw.githubusercontent.com/makehumancommunity/mpfb2/master/src/mpfb/data/3dobjs/base.obj (Git blob SHA d26635e9326e3cca30778fd7b9c00062b03cce09)
- rig.game_engine.json: https://raw.githubusercontent.com/makehumancommunity/mpfb2/master/src/mpfb/data/rigs/standard/rig.game_engine.json (e0903a1bc1ed7aae1516b1a8d0fe3085bbc6e5f0)
- weights.game_engine.json: https://raw.githubusercontent.com/makehumancommunity/mpfb2/master/src/mpfb/data/rigs/standard/weights.game_engine.json (c9366e4bfe5d1af69c66ebdf4065874b996af6b1)
- caucasian-male-old.target.gz: https://raw.githubusercontent.com/makehumancommunity/mpfb2/master/src/mpfb/data/targets/macrodetails/caucasian-male-old.target.gz (official CC0 morphology; only needed for old-male probe)
Source license: https://github.com/makehumancommunity/mpfb2/blob/master/LICENSE.md. Verify source Git blob hashes (SHA1 of "blob " + byte count + NUL + bytes). Morph data licensed using the same core asset terms. Asset source paths, hashes and formulas in the report allow reconstruction without copying the assets into the project repo.

Commands (from this directory):
    blender -b -t 4 -noaudio --python probe_mpfb.py
    MPFB_PROBE_VARIANT=old-male blender -b -t 4 -noaudio --python probe_mpfb.py
    node probe_three.mjs
    blender -b -t 4 -noaudio --python probe_modular.py
    node probe_modular_three.mjs
    blender -b -t 4 -noaudio --python probe_overlap.py
    blender -b -t 4 -noaudio --python probe_corrective.py
    blender -b -t 4 -noaudio --python probe_body_pose_surface.py

For official Blender Studio visual candidate: download v1.4.1 CC0 archive from https://download.blender.org/demo/asset-bundles/human-base-meshes/human-base-meshes-bundle-v1.4.1.zip, verify SHA256 811f43accbb31a88266d932f8f5563b2d13586fca0ba2693aad1f5fe582b3515, extract human_base_meshes_bundle.blend as official-human-base.blend here. Open with autoexecution disabled:
    blender -b --disable-autoexec official-human-base.blend -t 4 -noaudio --python probe_blender_asset.py
    blender -b -t 4 -noaudio --python render_base_head_comparison.py
    blender -b -t 4 -noaudio --python render_old_head.py

Optional older skin and separate eyes material/fit probes: scripts read only the needed CC0 public ZIP entries via HTTP Range, check response and ZIP CRC, don't install external code. Source: https://static.makehumancommunity.org/assets/assetpacks/skins02.html and https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html.
    python fetch_public_skin.py
    python fetch_eyes.py
    blender -b -t 4 -noaudio --python render_skin_eye_fit.py

The results.json file is the exact summarized JSON output of the original experiment. It contains negative evidence as well as successful structural checks. No physical-device benchmark, underlayer/armor art or gameplay validation was performed. Synthetic bend angles are local bone rotations, not anatomical joint angles. The nearest-normal correction deliberately demonstrates failure in deep flexion; do not incorporate it as an automatic production fix.

Final skin invariant regression (focused, not full Khronos validation):

    python audit_glb_skin.py --require mpfb-body-rig-probe.glb mpfb-old-male-rig-probe.glb modular-body-probe.glb

Historical V4/V5 fail required mode; no active skin node. See glb-skin-gate.json. This intentionally validates only actual referenced linear skin data and index/weight/bind invariants; visual/collision tests remain mandatory.
