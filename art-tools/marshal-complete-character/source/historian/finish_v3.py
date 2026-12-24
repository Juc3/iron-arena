import bpy,pathlib,collections,numpy as np,bmesh,json
from mathutils import Vector
P=pathlib.Path(__file__).resolve().parent
bpy.ops.wm.open_mainfile(filepath=str(P/'historian-v2.blend'),use_scripts=False)
removed=[]
for o in bpy.context.scene.objects:
 if not o.name.startswith('Character_Historian_Tome_DetailAtlas_') or o.type!='MESH':continue
 if not o.data.materials or o.data.materials[0].name!='Historian aged gilt':continue
 bm=bmesh.new();bm.from_mesh(o.data);bm.verts.ensure_lookup_table()
 unseen=set(bm.verts);cut=[]
 while unseen:
  start=unseen.pop();q=[start];comp=[start]
  while q:
   v=q.pop()
   for e in v.link_edges:
    n=e.other_vert(v)
    if n in unseen:unseen.remove(n);q.append(n);comp.append(n)
  pts=np.array([v.co for v in comp]);lo=pts.min(0);hi=pts.max(0);c=(lo+hi)/2;size=hi-lo
  # Nine decorative linked rings originally merged into the bronze detail batch.
  # Actual book top v2 at z1.15; these detached rings are behind/above cover.
  if .05<c[0]<.235 and -.325<c[1]<-.26 and 1.102<c[2]<1.175 and .018<size[2]<.04 and max(size[0],size[1])<.04:
   cut.extend(comp);removed.append({'center':c.tolist(),'size':size.tolist(),'vertices':len(comp)})
 if cut:bmesh.ops.delete(bm,geom=cut,context='VERTS');bm.to_mesh(o.data);o.data.update()
 bm.free()
assert len(removed)>=6,removed
(P/'removed-floating-links.json').write_text(json.dumps(removed,indent=2))
rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE');bpy.ops.object.select_all(action='DESELECT')
for o in bpy.context.scene.objects:
 if o.type=='MESH' and o.name.startswith('Character_Historian_'):o.select_set(True)
rig.select_set(True);bpy.context.view_layer.objects.active=rig;bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(P/'historian-v3.blend'))
bpy.ops.export_scene.gltf(filepath=str(P/'historian-v3.glb'),export_format='GLB',use_selection=True,export_animations=False,export_yup=True)
print('Removed',len(removed),'disconnected decorative links, remaining attachment harnesses unchanged.',flush=True)
