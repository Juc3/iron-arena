import bpy, numpy as np, json
from mathutils import Vector
bpy.ops.wm.open_mainfile(filepath='marshal-body-v7-assembly/marshal-clothed-v1.blend',use_scripts=False)
b=bpy.data.objects['Body_Inspection'];r=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
p=np.array([v.co for v in b.data.vertices]);n=np.array([v.normal for v in b.data.vertices]);g=[b.vertex_groups[i].name for i in range(len(b.vertex_groups))];w=np.zeros((len(p),len(g)))
for v in b.data.vertices:
 for gg in v.groups:w[v.index,gg.group]=gg.weight
b.data.calc_loop_triangles();F=np.array([t.vertices[:] for t in b.data.loop_triangles])
np.savez('marshal-body-v8-gauntlets/body.npz',p=p,n=n,w=w,F=F,g=np.array(g))
print('BODY MASK',[(m.name,m.type)for m in b.modifiers])
print('clothed',[(m.name,m.type)for m in bpy.data.objects['Body_ClothedSkin'].modifiers])
for side in ['l','r']:
 for bn in ['hand','thumb_01','thumb_02','thumb_03','index_01','index_02','index_03','middle_01','middle_02','middle_03','ring_01','ring_02','ring_03','pinky_01','pinky_02','pinky_03']:
  name=bn+'_'+side; pts=p[w[:,g.index(name)]>=.50]
  print(name,len(pts),pts.min(0),pts.max(0))
