import bpy,numpy as np, pathlib,math
from mathutils import Vector,Matrix
root=pathlib.Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(root/'mint-old-man-original.glb'))
o=next(o for o in bpy.context.scene.objects if o.type=='MESH');m=o.data;m.calc_loop_triangles();v=np.array([o.matrix_world@p.co for p in m.vertices]);F=np.array([t.vertices[:]for t in m.loop_triangles])
# Standalone approximate head normalization, includes source fused scalp. For sculpt transfer use only actual exterior face.
# Rotate 5 degrees upward to neutralize downward pose; coordinate orientation from actual front/profile.
p=v-v.mean(0);a=math.radians(-5);M=np.array([[1,0,0],[0,math.cos(a),-math.sin(a)],[0,math.sin(a),math.cos(a)]])
p=p@M.T;fac=.320/(p[:,2].max()-p[:,2].min());p*=fac;p[:,2]+=1.85-p[:,2].max();p[:,0]-=(p[:,0].max()+p[:,0].min())/2;p[:,1]+=-.045-(p[:,1].max()+p[:,1].min())/2
np.savez(root/'mint-normalized.npz',V=p,F=F)
print('bounds',p.min(0),p.max(0))
for z in np.arange(1.55,1.85,.01):
 q=p[(np.abs(p[:,2]-z)<.005)&(abs(p[:,0])<.012)]
 if len(q):print(round(z,3),np.round(q[q[:,1].argmin()],4))
