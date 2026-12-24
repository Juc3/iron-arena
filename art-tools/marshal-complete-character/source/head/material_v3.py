import bpy,pathlib,json
root=pathlib.Path(__file__).resolve().parent
bpy.ops.wm.open_mainfile(filepath=str(root/'marshal-v9-aged-head-v2.blend'),use_scripts=False)
replace={'marshal-age-color-2048.png':('marshal-age-color-v3-2048.jpg','sRGB'),'marshal-age-roughness-2048.png':('marshal-age-roughness-v3-2048.png','Non-Color'),'marshal-age-normal-2048.png':('marshal-age-normal-v3-2048.png','Non-Color'),'marshal-eye-amber-512.png':('marshal-eye-muted-amber-v3-512.png','sRGB')}
for mat in bpy.data.materials:
 if not mat.use_nodes or not mat.name.startswith('Marshal V9 /'):continue
 for node in mat.node_tree.nodes:
  if node.type=='TEX_IMAGE' and node.image and node.image.name in replace:
   fn,cs=replace[node.image.name];im=bpy.data.images.load(str(root/fn));im.colorspace_settings.name=cs;im.pack();node.image=im
  if node.type=='NORMAL_MAP':node.inputs['Strength'].default_value=.90
 p=mat.node_tree.nodes.get('Principled BSDF')
 if 'eyes' in mat.name:p.inputs['Roughness'].default_value=.34;p.inputs['Specular IOR Level'].default_value=.35
 # keep diffuse rough skin, actual normal maps only
for name in replace:
 im=bpy.data.images.get(name)
 if im and not im.users:bpy.data.images.remove(im)
rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE');body=bpy.data.objects['Body_Inspection'];eyes=[o for o in bpy.context.scene.objects if o.name.startswith('Marshal_ScanEyeFixed')]
bpy.ops.wm.save_as_mainfile(filepath=str(root/'marshal-v9-aged-head-v3.blend'))
bpy.ops.object.select_all(action='DESELECT')
for o in [rig,body,*eyes]:o.hide_set(False);o.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=str(root/'marshal-v9-aged-head-v3.glb'),export_format='GLB',use_selection=True,export_yup=True,export_animations=False)
m=json.loads((root/'head-manifest-v2.json').read_text());m['textures']=[v[0]for v in replace.values()];m['revision']='V3 material-only refinement: localized CC0 old Eurasian male diffuse donor cylindrical reprojection (not geometry), desaturated ghoul tone, soft orbital sunken pigmentation, subtle fine wrinkle normal/roughness and muted amber eyes. V2 head geometry frozen, including 609 locked eye-contact vertices.'
(root/'head-manifest-v3.json').write_text(json.dumps(m,indent=2))
