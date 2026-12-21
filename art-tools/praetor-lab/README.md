# Praetor asset pilot source

This is the isolated experiment for one Iron Arena character and one attack. It
does not replace live gameplay. The 12,444-triangle model contains 68 render
primitives grouped by moving joint and shared material. Color and material
parameters use the glTF standard PBR path; no external textures, online
generators, or runtime Blender dependency are involved.

The editable Blender file keeps separate plates, fins, linkages and joints. A
scripted rigid-part rig was selected for this mechanical pilot rather than
skinning a generated mesh or adding GameRig. Both hands are children of the
fantasy maul's transform; a two-link pose solve positions the arms on the grip
points and plants the feet. The selected whole-body move winds up, steps,
drops through the strike and recovers to rest. The maul visual prop is
fictional and not a real weapon design.

## Rebuild

Blender 4.3.2 and Python 3, from this directory:

```sh
export PRAETOR_OUT="$PWD/output"
blender -b --factory-startup -t 2 --python-exit-code 1 --python build.py
python3 pack.py "$PRAETOR_OUT/praetor.glb"
blender -b --factory-startup -t 2 --python-exit-code 1 \
  --python audit_glb.py -- "$PRAETOR_OUT/praetor.glb"
```

The browser format is +Y up, +Z forward. The glTF export packs one sampled
`Praetor_Maul_Overhead` clip with 23 paths, at 30 Hz for 36 samples. Sample 22
is the contact/impact pose; the first and last samples have the same pose.
Blender references: the official glTF 2.0 exporter and Python scene tooling.
GameRig, TripoSG, Stable Fast 3D, Blender MCP and Camera Shakify were candidates
for future trials, not dependencies tested or used by this build.
