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
 if group=='mantle':manifest.pop('mantleFitMorph',None)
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
print('PREFLIGHT REPLACEMENTS',json.dumps(replaced),flush=True)
