"""Assemble independent B2-fitted modules; no body sculpt or garment retarget deformation."""
import bpy, math, json, pathlib, sys, hashlib, bmesh, numpy as np
from mathutils import Matrix, Vector, Quaternion
P=pathlib.Path(__file__).resolve().parent
cfg=json.loads(pathlib.Path(sys.argv[-1]).read_text())
bpy.ops.wm.open_mainfile(filepath=cfg['body'],load_ui=False,use_scripts=False)
body=next(o for o in bpy.context.scene.objects if o.name=='Marshal_Studio_ContinuousAnatomy')
rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
assert len(rig.data.bones)==53
assert np.max(np.abs(np.array(rig.matrix_world)-np.eye(4)))<1e-6
for b in rig.pose.bones:b.matrix_basis=Matrix.Identity(4)
bpy.context.view_layer.update()
body.name='Body_Inspection'
eyes=[o for o in bpy.context.scene.objects if o.name.startswith('Marshal_ScanEyeFixed_')]
assert len(eyes)==2
ref={b.name:np.array(b.matrix_local) for b in rig.data.bones}
sourcev=np.array([v.co for v in body.data.vertices])
modules=[]; imported=[]
source_map=cfg.get('source_vertex_map',{})
def copy_body_weights(o):
 ids=source_map.get(o.name)
 if ids is None:return
 assert len(ids)==len(o.data.vertices),(o.name,len(ids),len(o.data.vertices))
 src_names={g.index:g.name for g in body.vertex_groups}
 dst_names={g.name:g for g in o.vertex_groups}
 for v in o.data.vertices:
  for grp in list(v.groups):o.vertex_groups[grp.group].remove([v.index])
  sw=[(src_names[g.group],g.weight) for g in body.data.vertices[ids[v.index]].groups if g.weight>1e-8]
  total=sum(w for n,w in sw)
  for n,w in sw:dst_names[n].add([v.index],w/total,'REPLACE')
 o['corrective_weight_source']='Exact contiguous B2 source vertex mapping'

def link_module(path,prefixes,group):
 with bpy.data.libraries.load(path,link=False) as (src,dst):
  target=[n for n in src.objects if any(n.startswith(p) for p in prefixes)]
  assert target,('no module object names',src.objects)
  dst.objects=target
 objs=dst.objects
 for o in objs:bpy.context.collection.objects.link(o)
 bpy.context.view_layer.update()
 src_rigs=set()
 for o in objs:
  assert o.type=='MESH',o.name
  old_mod=[m for m in o.modifiers if m.type=='ARMATURE']
  assert len(old_mod)==1,(o.name,[(m.name,m.type) for m in o.modifiers])
  oldrig=old_mod[0].object
  assert oldrig and oldrig.type=='ARMATURE'
  src_rigs.add(oldrig)
  assert set(b.name for b in oldrig.data.bones)==set(ref)
  assert max(np.max(np.abs(np.array(b.matrix_local)-ref[b.name])) for b in oldrig.data.bones)<1e-6
  assert np.max(np.abs(np.array(o.matrix_world)-np.eye(4)))<1e-6,(o.name,np.array(o.matrix_world))
  o.parent=rig;o.matrix_parent_inverse=Matrix.Identity(4);o.matrix_basis=Matrix.Identity(4)
  old_mod[0].object=rig
  o['assembly_module']=group
  copy_body_weights(o)
  imported.append(o)
 for x in src_rigs:
  assert x!=rig
  bpy.data.objects.remove(x,do_unlink=True)
 modules.append({'group':group,'meshNodes':[o.name for o in objs]})
for x in cfg['modules']:link_module(x['path'],x['prefixes'],x['group'])
assert len([o for o in bpy.context.scene.objects if o.type=='ARMATURE'])==1
mask=cfg.get('covered_polygons',[])
assert len(set(mask))==len(mask)
assert all(0<=j<len(body.data.polygons) for j in mask)
masked=body.copy()
masked.data=body.data.copy()
masked.name='Body_ClothedSkin'
bpy.context.collection.objects.link(masked)
bm=bmesh.new();bm.from_mesh(masked.data);bm.faces.ensure_lookup_table();bm.verts.ensure_lookup_table()
bmesh.ops.delete(bm,geom=[bm.faces[i] for i in mask],context='FACES_ONLY')
bm.to_mesh(masked.data);bm.free();masked.data.update()
assert len(masked.data.polygons)==len(body.data.polygons)-len(mask)
assert len(masked.data.vertices)==len(sourcev)
assert np.max(np.abs(np.array([v.co for v in masked.data.vertices])-sourcev))<1e-7
body['assembly_module']='inspection'
masked['assembly_module']='clothed'
for o in eyes:o['assembly_module']='eyes'
objs=[body,masked,*eyes,*imported]
report={'base':cfg['body'],'mask_faces':len(mask),'bodyNodes':[body.name],'clothedBodyNodes':[masked.name],'eyeNodes':[o.name for o in eyes],'modules':modules,'maskRequiredModules':['tunic','trousers'],'maskRequiredNodes':['Garment_Tunic','Garment_Trousers'],'mesh':{}}
for o in objs:
 o.hide_set(False);o.hide_render=False;o.hide_viewport=False
 assert o.parent==rig
 assert any(m.type=='ARMATURE' and m.object==rig for m in o.modifiers)
 groups={g.index:g.name for g in o.vertex_groups}
 def weightcheck(v):
  ws=[(groups[g.group],g.weight) for g in v.groups if g.weight>1e-8]
  assert all(n in ref for n,w in ws),(o.name,v.index,ws)
  return len(ws),abs(sum(w for n,w in ws)-1)
 weights=np.array([weightcheck(v) for v in o.data.vertices])
 assert np.max(weights[:,1])<1e-5 and np.max(weights[:,0])<=4,(o.name,weights.max(axis=0))
 o.data.calc_loop_triangles()
 # zero-area after mask deletion irrelevant; exporter excludes unused verts
 pts=np.asarray([v.co for v in o.data.vertices])
 report['mesh'][o.name]={'vertices':len(pts),'triangles':len(o.data.loop_triangles),'bounds':[pts.min(0).tolist(),pts.max(0).tolist()],'maxInfluences':int(weights[:,0].max()),'maxWeightError':float(weights[:,1].max()),'materials':[m.name if m else '' for m in o.data.materials], 'shapeKeys': list(o.data.shape_keys.key_blocks.keys()) if o.data.shape_keys else []}
bpy.ops.object.select_all(action='DESELECT')
for o in [rig,*objs]:o.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=str(P/'marshal-clothed-v1.glb'),export_format='GLB',use_selection=True,export_animations=False,export_yup=True,export_extras=True)
# Save actual authored assembly with all layers, default visual hide author inspection.
body.hide_set(True);body.hide_render=True;masked.hide_set(False)
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(P/'marshal-clothed-v1.blend'))
(P/'assembly-manifest.json').write_text(json.dumps(report,indent=2))
print('ASSEMBLY DONE',json.dumps(report),flush=True)
