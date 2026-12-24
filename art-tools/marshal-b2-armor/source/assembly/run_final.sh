#!/bin/bash
set -e
cd "$(dirname "$0")/.."
blender -b -t 4 -P marshal-body-v8-assembly/assemble.py -- "$PWD/marshal-body-v8-assembly/config-final.json" > marshal-body-v8-assembly/final-assemble.log 2>&1
python marshal-body-v8-assembly/dedupe_image_bytes.py
python character-pipeline-research/audit_glb_skin.py --require marshal-body-v8-assembly/marshal-armored-v8.glb > marshal-body-v8-assembly/glb-audit.json
python marshal-body-v8-assembly/audit_exact.py
python marshal-body-v8-assembly/audit_materials.py
python marshal-body-v8-assembly/audit_preserved.py || echo 'Accessor audit needs investigation; do not claim pass'
python marshal-body-v8-assembly/split_gltf.py
blender -b -t 2 -P marshal-body-v8-assembly/audit_source.py > marshal-body-v8-assembly/source-preservation-audit.log 2>&1
blender -b -t 5 -P marshal-body-v8-assembly/render_assembly.py -- --glb > marshal-body-v8-assembly/render-final.log 2>&1
