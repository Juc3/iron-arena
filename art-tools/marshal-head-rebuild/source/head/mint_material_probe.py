import bpy,pathlib
root=pathlib.Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(root/'mint-old-man-original.glb'));o=next(o for o in bpy.context.scene.objects if o.type=='MESH')
print('uv',list(o.data.uv_layers.keys()),'materials',[m.name for m in o.data.materials])
for m in o.data.materials:
 for n in m.node_tree.nodes:
  print(n.type,n.name, n.image.name if n.type=='TEX_IMAGE' and n.image else '')
  if n.type=='TEX_IMAGE'and n.image:print(n.image.size[:],n.image.colorspace_settings.name)
