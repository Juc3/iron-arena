import bpy
bpy.ops.wm.open_mainfile(filepath='marshal-body-v7-assembly/marshal-clothed-v1.blend',use_scripts=False)
for o in bpy.context.scene.objects:
 if o.type=='MESH':
  print('MESH',o.name,len(o.data.vertices),o.hide_render,[(m.name,m.type) for m in o.modifiers])
for b in next(o for o in bpy.context.scene.objects if o.type=='ARMATURE').data.bones:
 if any(k in b.name for k in ['hand','thumb','index','middle','ring','pinky','lowerarm']):
  print('BONE',b.name,b.head_local[:],b.tail_local[:],b.parent.name)
