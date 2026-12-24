import bpy, pathlib, math, json
root=pathlib.Path(__file__).resolve().parent
bpy.ops.wm.open_mainfile(filepath=str(root/'marshal-v8-gauntlets-v4.blend'),use_scripts=False)
mods=[o for o in bpy.context.scene.objects if o.name.startswith('Armor_Gauntlets_')];rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
for o in mods:
 a=o.data.color_attributes['ForgedColor']
 for i,item in enumerate(a.data):
  col=item.color
  if 'Glove_' in o.name:
   # True charcoal leather, not light beige. Small mottling remains.
   q=.84+.16*math.sin(i*1.43)
   item.color=(.009*q,.008*q,.0075*q,1)
  elif col[0]>.13:
   item.color=(col[0]*.60,col[1]*.64,col[2]*.73,1)
  else:
   item.color=(col[0]*.65,col[1]*.70,col[2]*.76,1)
for m in bpy.data.materials:
 if m.name.startswith('GAUNTLET /'):
  p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Roughness'].default_value={'GAUNTLET / night-forged tempered steel':.47,'GAUNTLET / tarnished brass chased edge':.51,'GAUNTLET / dark iron plate underside':.59,'GAUNTLET / oiled charcoal calf glove':.71}.get(m.name,.5)
bpy.ops.object.select_all(action='DESELECT')
for o in [rig,*mods]:o.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=str(root/'marshal-v8-gauntlets-v5.glb'),export_format='GLB',use_selection=True,export_yup=True,export_animations=False)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'marshal-v8-gauntlets-v5.blend'))
m=json.loads((root/'manifest-v4.json').read_text());m['revision']='V5: material-only dark charcoal calfskin, toned-down brass and aged steel; exact V4 geometry and weights unchanged.'
(root/'manifest-v5.json').write_text(json.dumps(m,indent=2))
