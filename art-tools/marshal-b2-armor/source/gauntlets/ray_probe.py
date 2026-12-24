import bpy, numpy as np, math
from mathutils import Vector
from mathutils.bvhtree import BVHTree
bpy.ops.wm.open_mainfile(filepath='marshal-body-v7-assembly/marshal-clothed-v1.blend',use_scripts=False)
b=bpy.data.objects['Body_Inspection'];r=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
V=[v.co.copy() for v in b.data.vertices];b.data.calc_loop_triangles();F=[f.vertices[:] for f in b.data.loop_triangles];tree=BVHTree.FromPolygons(V,F,all_triangles=True)
for s in ['l','r']:
 for fing in ['thumb','index','middle','ring','pinky']:
  for j in range(1,4):
   name=f'{fing}_{j:02}_{s}';bo=r.data.bones[name];d=(bo.tail_local-bo.head_local).normalized();out=Vector((1 if s=='l' else -1,0,0));out=(out-d*d.dot(out)).normalized();side=d.cross(out).normalized();res=[]
   for t in [.15,.3,.45,.6,.75,.85]:
    c=bo.head_local.lerp(bo.tail_local,t)
    for a in [-50,-25,0,25,50]:
     w=out*math.cos(math.radians(a))+side*math.sin(math.radians(a));p,n,i,dst=tree.ray_cast(c+w*.04,-w,.08)
     res.append(None if p is None else round((p-c).dot(w),4))
   print(name,'minmax',min(x for x in res if x is not None),max(x for x in res if x is not None),'miss',sum(x is None for x in res))
