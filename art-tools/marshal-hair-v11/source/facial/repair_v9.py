import bpy,pathlib,json
P=pathlib.Path(__file__).resolve().parent
bpy.ops.wm.open_mainfile(filepath=str(P/'facial-tufts-v6.blend'),use_scripts=False)
mat=bpy.data.materials['V11 facial tuft atlas | directional silver'];mask=next(n for n in mat.node_tree.nodes if n.type=='MATH' and n.operation=='GREATER_THAN'); mask.inputs[1].default_value=.10
tex=next(n for n in mat.node_tree.nodes if n.type=='TEX_IMAGE' and n.image.name.startswith('beard-atlas-v6'));tex.image=bpy.data.images.load(str(P/'beard-atlas-v9-coverage.png'));tex.image.pack()
rig=bpy.data.objects['MarshalStudio53Rig'];objs=[o for o in bpy.context.scene.objects if o.name.startswith(('Character_Beard_V11_','Character_Hair_V11_Brow'))]
bpy.ops.wm.save_as_mainfile(filepath=str(P/'facial-tufts-v9.blend'),compress=True)
bpy.ops.object.select_all(action='DESELECT');rig.select_set(True)
for o in objs:o.select_set(True)
bpy.context.view_layer.objects.active=rig;bpy.ops.export_scene.gltf(filepath=str(P/'facial-tufts-v9.glb'),export_format='GLB',use_selection=True,export_yup=True,export_animations=False,export_tangents=True)
