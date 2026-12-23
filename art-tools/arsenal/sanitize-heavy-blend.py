"""Public source hygiene: pack-preserving relative texture paths, no linked libraries.
Run with Blender against the authored .blend and a new output file.
"""
import bpy,sys
from pathlib import Path
out=Path(sys.argv[sys.argv.index('--')+1]).resolve()
assert not bpy.data.libraries,'Unexpected external linked library'
assert not bpy.data.texts,'Unexpected embedded text block'
for im in bpy.data.images:
 if im.source!='FILE':continue
 assert im.packed_file,'Missing packed image '+im.name
 safe='//textures/'+Path(im.filepath).name
 im.filepath_raw=safe
 for p in im.packed_files:
  p.filepath=safe
for screen in bpy.data.screens:
 for area in screen.areas:
  for space in area.spaces:
   if space.type=='FILE_BROWSER' and space.params:space.params.directory=b'//'
for scene in bpy.data.scenes:
 scene.render.filepath='//renders/'
bpy.ops.wm.save_as_mainfile(filepath=str(out),compress=True,relative_remap=False)
