"""V9 full character assembly from exact approved V8: aged head, hair/beard, revised ceremonial cloak and historian regalia."""
import bpy, pathlib, json, numpy as np,sys,hashlib
from mathutils import Matrix
P=pathlib.Path(__file__).resolve().parent;root=P.parent
cfg=json.loads(pathlib.Path(sys.argv[-1]).read_text())
base=root/'marshal-body-v8-assembly/marshal-armored-v8.blend'
manifest=json.loads((root/'marshal-body-v8-assembly/assembly-manifest.json').read_text())
assert hashlib.sha256(base.read_bytes()).hexdigest()=='838a27838f0fe7b2b30ff91d31d621222392cdf6660d71f9e6649bfe69ca0952'
bpy.ops.wm.open_mainfile(filepath=str(base),load_ui=False,use_scripts=False)
rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
assert len(rig.data.bones)==53
ref={b.name:np.asarray(b.matrix_local) for b in rig.data.bones}
for b in rig.pose.bones:b.matrix_basis=Matrix.Identity(4)
bpy.context.view_layer.update()
archive=bpy.data.collections.new('V8 predecessor cloak archive (excluded from runtime)');bpy.context.scene.collection.children.link(archive)
archive.hide_render=True;archive.hide_viewport=True
retired=set()
for group in cfg.get('retire_groups',[]):
 sel=[m for m in manifest['modules'] if m['group']==group];assert len(sel)==1,group
 for name in sel[0]['meshNodes']:
  o=bpy.data.objects[name];retired.add(name)
  # Keep original separate meshes and skin data in authoring scene, but hide and exclude from export.
  for coll in list(o.users_collection):coll.objects.unlink(o)
  archive.objects.link(o);o.hide_render=True;o.hide_viewport=True
 manifest['modules'].remove(sel[0])
 if group=='mantle':
  manifest.pop('mantleFitMorph',None)
  manifest['predecessorV8ClothFit']=manifest.pop('v8_cloth_fit',{})
 for name in sel[0]['meshNodes']:manifest['mesh'].pop(name,None)
manifest['retiredV8AuthoringOnly']=sorted(retired)
active=[o for o in bpy.context.scene.objects if o.type=='MESH' and o.name not in retired]
new=[];replaced={}
def check_rig(o):
 oldmods=[m for m in o.modifiers if m.type=='ARMATURE']
 assert len(oldmods)==1,(o.name,[(m.name,m.type)for m in o.modifiers])
 old=oldmods[0].object;assert old and old.type=='ARMATURE'
 assert set(b.name for b in old.data.bones)==set(ref)
 assert max(np.max(np.abs(np.asarray(b.matrix_local)-ref[b.name]))for b in old.data.bones)<1e-6
 assert np.max(np.abs(np.asarray(o.matrix_world)-np.eye(4)))<1e-6,(o.name,np.asarray(o.matrix_world))
 return oldmods[0],old
def weights(o):
 groups={g.index:g.name for g in o.vertex_groups}
 return [tuple(sorted((groups[g.group],g.weight)for g in v.groups))for v in o.data.vertices]
def import_replacements(module):
 path=module['path'];mapping=module['replacements']
 with bpy.data.libraries.load(path,link=False)as(src,dst):
  assert all(n in src.objects for n in mapping.values()),(path,src.objects)
  dst.objects=list(mapping.values())
 obs=dst.objects
 for o in obs:bpy.context.collection.objects.link(o)
 bpy.context.view_layer.update()
 olds=set()
 for(target,source),temp in zip(mapping.items(),obs):
  mod,old=check_rig(temp);olds.add(old);existing=bpy.data.objects[target]
  a=existing.data;b=temp.data
  assert len(a.vertices)==len(b.vertices) and len(a.polygons)==len(b.polygons),(target,len(a.vertices),len(b.vertices))
  assert all(tuple(x.vertices)==tuple(y.vertices)for x,y in zip(a.polygons,b.polygons)),target
  assert [g.name for g in existing.vertex_groups]==[g.name for g in temp.vertex_groups],(target,'group ordering differs')
  assert weights(existing)==weights(temp),(target,'skin weights changed')
  coords=np.array([v.co for v in a.vertices]);newcoords=np.array([v.co for v in b.vertices]);delta=np.linalg.norm(newcoords-coords,axis=1)
  zfloor=float(module.get('minimum_change_z',1.50));assert np.max(delta[coords[:,2]<zfloor],initial=0)<1e-7,(target,'below permitted region changed')
  # Keep object/rig/weight groups exactly; replace only mesh data with revised geometry/material/color UV.
  existing.data=b
  replaced[target]={'source':source,'changed_vertices':int(np.count_nonzero(delta>1e-7)),'max_displacement_m':float(delta.max()),'minimum_changed_z':float(coords[delta>1e-7,2].min()) if np.any(delta>1e-7) else None,'weights_and_topology_unchanged':True}
  bpy.data.objects.remove(temp,do_unlink=True)
 for old in olds:assert old!=rig;bpy.data.objects.remove(old,do_unlink=True)
for module in cfg.get('replacements',[]):import_replacements(module)
for module in cfg['sources']:
 f=module['path'];groups=module['groups']
 with bpy.data.libraries.load(f,link=False) as(src,dst):
  names=[n for n in src.objects if any(n.startswith(p)for p in groups.values())]
  assert names,(f,src.objects)
  dst.objects=names
 imported=dst.objects
 for o in imported:bpy.context.collection.objects.link(o)
 bpy.context.view_layer.update()
 olds=set()
 for o in imported:
  assert o.type=='MESH'
  mod,old=check_rig(o);olds.add(old)
  o.parent=rig;o.matrix_parent_inverse=Matrix.Identity(4);o.matrix_basis=Matrix.Identity(4);mod.object=rig
  group=next(g for g,p in groups.items()if o.name.startswith(p));o['assembly_module']=group;o['defaultVisible']=True
  new.append(o)
 for old in olds:assert old!=rig;bpy.data.objects.remove(old,do_unlink=True)
 for group,prefix in groups.items():
  nodes=[o.name for o in imported if o.name.startswith(prefix)]
  assert nodes,(group,prefix)
  manifest['modules'].append({'group':group,'meshNodes':nodes})
assert len([o for o in bpy.context.scene.objects if o.type=='ARMATURE'])==1
# Optional new cloak fit target is carried from the approved specialist source.
morph=cfg.get('cloak_morph')
if morph:
 group=morph['group'];nodes=next(m['meshNodes']for m in manifest['modules']if m['group']==group)
 targets=[]
 for name in nodes:
  o=bpy.data.objects[name]
  keys=o.data.shape_keys.key_blocks if o.data.shape_keys else None
  if keys and keys.get(morph['name']):
   keys[morph['name']].value=1.;targets.append(name)
 assert targets
 manifest['mantleFitMorph']={'name':morph['name'],'meshNodes':targets,'activeWhenAnyModules':['armor-torso','armor-shoulders'],'defaultWeight':1.0}
pose_morphs=cfg.get('cloak_pose_morphs')
if pose_morphs:
 group=pose_morphs['group'];candidate_nodes=next(m['meshNodes']for m in manifest['modules']if m['group']==group)
 node_targets={}
 requested=set(pose_morphs['targets'].values()) | set(pose_morphs.get('unusedTargets',[]))
 for name in candidate_nodes:
  o=bpy.data.objects[name];keys=o.data.shape_keys.key_blocks if o.data.shape_keys else None
  found=[]
  if keys:
   for n in requested:
    if keys.get(n):keys[n].value=0.;found.append(n)
  if found:node_targets[name]=sorted(found)
 assert node_targets and requested<=set(n for arr in node_targets.values()for n in arr)
 manifest['cloakPoseMorphs']={'group':group,'meshNodes':list(node_targets),'nodeTargets':node_targets,'targets':pose_morphs['targets'],'unusedTargets':pose_morphs.get('unusedTargets',[]),'defaultWeight':0.0,'note':'Authored corrective only on explicitly mapped viewer poses, no cloth simulation.'}
objs=active+new;assert len(set(o.name for o in objs))==len(objs)
for o in objs:
 o.hide_set(False);o.hide_render=False;o.hide_viewport=False
 assert o.parent==rig
 assert any(m.type=='ARMATURE' and m.object==rig for m in o.modifiers)
 groups={g.index:g.name for g in o.vertex_groups}
 def wc(v):
  ws=[(groups[g.group],g.weight)for g in v.groups if g.weight>1e-8]
  assert all(n in ref for n,w in ws),(o.name,v.index,ws)
  return len(ws),abs(sum(w for n,w in ws)-1)
 mx=np.asarray([wc(v)for v in o.data.vertices]).max(axis=0)
 assert mx[0]<=4 and mx[1]<1e-5,(o.name,mx)
 if o not in new and o.name not in replaced:continue
 o.data.calc_loop_triangles();pts=np.array([v.co for v in o.data.vertices])
 manifest['mesh'][o.name]={'vertices':len(pts),'triangles':len(o.data.loop_triangles),'bounds':[pts.min(0).tolist(),pts.max(0).tolist()], 'maxInfluences':int(mx[0]),'maxWeightError':float(mx[1]),'materials':[m.name if m else '' for m in o.data.materials], 'shapeKeys':list(o.data.shape_keys.key_blocks.keys()) if o.data.shape_keys else []}
base_body=bpy.data.objects['Body_Inspection'];base_body['defaultVisible']=False
bpy.ops.object.select_all(action='DESELECT')
for o in [rig,*objs]:o.select_set(True)
bpy.context.view_layer.objects.active=rig
if not cfg.get('preview_source_only'):bpy.ops.export_scene.gltf(filepath=str(P/'marshal-complete-v9.glb'),export_format='GLB',use_selection=True,export_animations=False,export_yup=True,export_extras=True)
base_body.hide_set(True);base_body.hide_render=True
bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(P/('preliminary.blend' if cfg.get('preview_source_only') else 'marshal-complete-v9.blend')),compress=not cfg.get('preview_source_only',False))
manifest['assembly_base']=str(base);manifest['v9_replacements']=replaced
manifest['v9_sources']=[{**s,'sha256':hashlib.sha256(pathlib.Path(s['path']).read_bytes()).hexdigest()} for s in cfg.get('replacements',[])+cfg['sources']]
manifest['coverage_changes']='V8 body mask unchanged. Age head stays opaque in both inspection and clothed body variants; original V8 cloak archived in authoring and comparison, new ceremonial cloak independent.'
if cfg.get('preview_source_only'):
 (P/'preliminary-manifest.json').write_text(json.dumps(manifest,indent=2));print('PRELIMINARY SOURCE DONE',flush=True);sys.exit(0)
manifest['final_glb_sha256']=hashlib.sha256((P/'marshal-complete-v9.glb').read_bytes()).hexdigest()
manifest['final_authoring_sha256']=hashlib.sha256((P/'marshal-complete-v9.blend').read_bytes()).hexdigest()
(P/'assembly-manifest.json').write_text(json.dumps(manifest,indent=2))
print('ASSEMBLY V9 DONE',manifest['final_glb_sha256'],flush=True)
