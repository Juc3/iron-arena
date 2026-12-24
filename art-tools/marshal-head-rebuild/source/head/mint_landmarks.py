import bpy,pathlib,numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
root=pathlib.Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(root/'mint-old-man-original.glb'));o=next(o for o in bpy.context.scene.objects if o.type=='MESH')
a=np.load(root/'mint-normalized.npz');P=a['V'];F=a['F'];t=BVHTree.FromPolygons(P,F,all_triangles=True)
# Grid of actual front depth near eye orbit. Dense eye-bound samples establish surface location.
for z in np.arange(1.706,1.738,.004):
 row=[]
 for x in np.arange(.015,.061,.005):
  p,n,i,d=t.ray_cast(Vector((x,-.30,z)),Vector((0,1,0)),.45)
  row.append(round(float(p.y),4)if p else None)
 print(round(z,3),row)
