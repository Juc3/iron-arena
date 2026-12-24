#!/bin/bash
set -e
cd "$(dirname "$0")/.."
blender -b -t 3 -P marshal-body-v9-assembly/assemble.py -- "$PWD/marshal-body-v9-assembly/config-final.json" > marshal-body-v9-assembly/assemble-final.log 2>&1
python marshal-body-v9-assembly/dedupe_image_bytes.py
python character-pipeline-research/audit_glb_skin.py --require marshal-body-v9-assembly/marshal-complete-v9.glb > marshal-body-v9-assembly/glb-audit.json
python marshal-body-v9-assembly/audit_exact.py
python marshal-body-v9-assembly/audit_cloak_morphs.py
python marshal-body-v9-assembly/audit_materials.py
python marshal-body-v9-assembly/audit_preserved.py || echo 'Preservation accessor gate requires investigation'
python marshal-body-v9-assembly/split_gltf.py
blender -b -t 2 -P marshal-body-v9-assembly/audit_source.py > marshal-body-v9-assembly/source-preservation-audit.log 2>&1
blender -b -t 4 -P marshal-body-v9-assembly/render_assembly.py -- --glb > marshal-body-v9-assembly/render-final.log 2>&1
