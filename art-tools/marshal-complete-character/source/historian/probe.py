import bpy,numpy as np
from mathutils import Vector
r=next(o for o in bpy.data.objects if o.type=='ARMATURE')
print('RIG',r.name,tuple(r.location),[b.name for b in r.data.bones if any(k in b.name.lower() for k in ['pelvis','hip','spine','thigh','hand'])])
for o in bpy.context.scene.objects:
 if o.type=='MESH' and any(k in o.name for k in ['Belt','Tasset','Body_Clothed','Tunic','Fauld','Sash','Trousers']):
  pts=np.array([o.matrix_world@v.co for v in o.data.vertices]);print(o.name,pts.min(0).round(3),pts.max(0).round(3))
