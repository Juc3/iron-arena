import bpy,numpy as np,pathlib,collections
from mathutils.bvhtree import BVHTree
root=pathlib.Path(__file__).resolve().parent
bpy.ops.wm.open_mainfile(filepath=str(root.parent/'marshal-body-v8-assembly/marshal-armored-v8.blend'),use_scripts=False)
b=bpy.data.objects['Body_Inspection'];m=b.data;m.calc_loop_triangles();V=np.array([v.co for v in m.vertices]);F=np.array([t.vertices[:]for t in m.loop_triangles]);t=BVHTree.FromPolygons(V,F,all_triangles=True)
lock=set()
for e in [o for o in bpy.context.scene.objects if o.name.startswith('Marshal_ScanEyeFixed')]:
 e.data.calc_loop_triangles();et=BVHTree.FromPolygons([v.co for v in e.data.vertices],[q.vertices[:]for q in e.data.loop_triangles],all_triangles=True)
 p=t.overlap(et)
 for i,j in p:lock.update(F[i].tolist())
# Expand 1 topological ring, then smooth geodesic-like distance falloff on actual rest coords.
adj=collections.defaultdict(set)
for a,c,d in F:
 for x,y in [(a,c),(a,d),(c,d)]:adj[x].add(y);adj[y].add(x)
core=set(lock)
for i in list(lock):core.update(adj[i])
np.save(root/'eye_locked_indices.npy',np.array(sorted(core),int))
print('EYE LOCK',len(lock),'expanded',len(core),flush=True)
