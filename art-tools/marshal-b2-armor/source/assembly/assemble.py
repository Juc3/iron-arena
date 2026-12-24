"""V8 additive modular armor assembly. Exact underlying V7 approved clothing and B2 body preserved."""
import bpy, pathlib, json, numpy as np, sys, hashlib
from mathutils import Matrix
P=pathlib.Path(__file__).resolve().parent; root=P.parent
cfg=json.loads(pathlib.Path(sys.argv[-1]).read_text())
base=root/'marshal-body-v7-assembly/marshal-clothed-v1.blend'
manifest_path=root/'marshal-body-v7-assembly/assembly-manifest.json'
manifest=json.loads(manifest_path.read_text())
assert hashlib.sha256(base.read_bytes()).hexdigest()=='1580c0edf1573ca054c720ea358950592493587b010b5708b406a88521aebbc6'
bpy.ops.wm.open_mainfile(filepath=str(base),load_ui=False,use_scripts=False)
rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
assert len(rig.data.bones)==53
ref={b.name:np.array(b.matrix_local) for b in rig.data.bones}
for b in rig.pose.bones:b.matrix_basis=Matrix.Identity(4)
bpy.context.view_layer.update()
base_objects=list(o for o in bpy.context.scene.objects if o.type=='MESH')
for o in base_objects:assert o.parent==rig, o.name
armor=[]
for module in cfg['sources']:
 f=module['path']; groups=module['groups']
 with bpy.data.libraries.load(f,link=False) as (src,dst):
  names=[n for n in src.objects if any(n.startswith(p) for p in groups.values())]
  assert names,(f,src.objects)
  dst.objects=names
 imported=dst.objects
 for o in imported:bpy.context.collection.objects.link(o)
 bpy.context.view_layer.update()
 src_rigs=set()
 for o in imported:
  assert o.type=='MESH',o.name
  oldmods=[m for m in o.modifiers if m.type=='ARMATURE']
  assert len(oldmods)==1,(o.name,[(m.name,m.type)for m in o.modifiers])
  mod=oldmods[0];oldrig=mod.object
  assert oldrig and oldrig.type=='ARMATURE'
  src_rigs.add(oldrig)
  assert set(b.name for b in oldrig.data.bones)==set(ref)
  assert max(np.max(np.abs(np.array(b.matrix_local)-ref[b.name])) for b in oldrig.data.bones)<1e-6
  assert np.max(np.abs(np.array(o.matrix_world)-np.eye(4)))<1e-6,(o.name,np.array(o.matrix_world))
  o.parent=rig;o.matrix_parent_inverse=Matrix.Identity(4);o.matrix_basis=Matrix.Identity(4);mod.object=rig
  group=next(g for g,p in groups.items() if o.name.startswith(p))
  o['assembly_module']=group
  armor.append(o)
 for oldrig in src_rigs:
  assert oldrig!=rig
  bpy.data.objects.remove(oldrig,do_unlink=True)
 for group,prefix in groups.items():
  nodes=[o.name for o in imported if o.name.startswith(prefix)]
  assert nodes,(group,prefix)
  manifest['modules'].append({'group':group,'meshNodes':nodes})
assert len([o for o in bpy.context.scene.objects if o.type=='ARMATURE'])==1
assert len(set(o.name for o in armor))==len(armor)
if cfg.get('fit_mantle',False):
 exec(compile((P/'fit_mantle.py').read_text(),str(P/'fit_mantle.py'),'exec'))
 mantle_fit=fit_mantle(armor,base_objects)
 manifest['v8_cloth_fit']=mantle_fit
 manifest['mantleFitMorph']={'name':'ArmorFit_V8','meshNodes':list(mantle_fit),'activeWhenAnyModules':['armor-torso','armor-shoulders'],'defaultWeight':1.0}
 for n,m in mantle_fit.items():
  o=bpy.data.objects[n];pts=np.array([v.co for v in o.data.shape_keys.key_blocks['ArmorFit_V8'].data]);manifest['mesh'][n]['shapeKeys']=['Basis','ArmorFit_V8']
  manifest['mesh'][n]['bounds']=[pts.min(0).tolist(),pts.max(0).tolist()]
 print('MANTLE FIT',json.dumps(mantle_fit),flush=True)
objs=base_objects+armor
for o in objs:
 o.hide_set(False);o.hide_render=False;o.hide_viewport=False
 assert o.parent==rig
 assert any(m.type=='ARMATURE' and m.object==rig for m in o.modifiers)
 if o not in armor:continue
 groups={g.index:g.name for g in o.vertex_groups}
 def wc(v):
  ws=[(groups[g.group],g.weight)for g in v.groups if g.weight>1e-8]
  assert all(n in ref for n,w in ws),(o.name,v.index,ws)
  return len(ws),abs(sum(w for n,w in ws)-1)
 weights=np.asarray([wc(v)for v in o.data.vertices])
 assert weights.max(axis=0)[1]<1e-5 and weights.max(axis=0)[0]<=4,(o.name,weights.max(axis=0))
 o.data.calc_loop_triangles()
 pts=np.array([v.co for v in o.data.vertices])
 manifest['mesh'][o.name]={'vertices':len(pts),'triangles':len(o.data.loop_triangles),'bounds':[pts.min(0).tolist(),pts.max(0).tolist()], 'maxInfluences':int(weights[:,0].max()),'maxWeightError':float(weights[:,1].max()),'materials':[m.name if m else '' for m in o.data.materials], 'shapeKeys':list(o.data.shape_keys.key_blocks.keys()) if o.data.shape_keys else []}
 o['defaultVisible']=True
# Exact V7 underlayers retained; hide redundant full body in native authoring file after GLB export.
base_body=bpy.data.objects['Body_Inspection']
base_body['defaultVisible']=False
bpy.data.objects['Body_ClothedSkin']['defaultVisible']=True
bpy.ops.object.select_all(action='DESELECT')
for o in [rig,*objs]:o.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=str(P/'marshal-armored-v8.glb'),export_format='GLB',use_selection=True,export_animations=False,export_yup=True,export_extras=True)
base_body.hide_set(True);base_body.hide_render=True
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(P/'marshal-armored-v8.blend'))
manifest['assembly_base']=str(base)
manifest['armor_sources']=[{**s,'sha256':hashlib.sha256(pathlib.Path(s['path']).read_bytes()).hexdigest()} for s in cfg['sources']]
manifest['coverage_changes']='Body mask unchanged. All armor independently overlays opaque V7 garment modules; optional V8 mantle localized cloth fit recorded separately.'
manifest['final_glb_sha256']=hashlib.sha256((P/'marshal-armored-v8.glb').read_bytes()).hexdigest()
manifest['final_authoring_sha256']=hashlib.sha256((P/'marshal-armored-v8.blend').read_bytes()).hexdigest()
(P/'assembly-manifest.json').write_text(json.dumps(manifest,indent=2))
print('ASSEMBLY V8 DONE',manifest['final_glb_sha256'],flush=True)
