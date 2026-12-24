import bpy,json,numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from pathlib import Path
P=Path(__file__).parent;report={}
Y=np.array([-.156,-.145,-.130,-.115,-.100,-.085,-.070,-.055,-.040,-.025]);CX=np.array([.239,.240,.245,.248,.246,.242,.237,.232,.230,.224])
def ev(o):
 e=o.evaluated_get(bpy.context.evaluated_depsgraph_get());m=e.to_mesh();m.calc_loop_triangles();v=[e.matrix_world@x.co for x in m.vertices];f=[tuple(t.vertices) for t in m.loop_triangles];e.to_mesh_clear();return v,f
for side,sign in [('L',1),('R',-1)]:
 boot=bpy.data.objects['Marshal_Regalia_Boots_Upper_'+side];v,f=ev(boot);bv=BVHTree.FromPolygons(v,f,all_triangles=True)
 A=np.array([tuple(x.co) for x in boot.data.vertices]);sample=A[(abs(A[:,1]+.08)<.012)&(A[:,2]<.12)];side_shift=(sample[:,0].min()+sample[:,0].max())*.5-sign*.242
 obs=[o for o in bpy.data.objects if o.name.startswith('Armor_Lower_Sabaton_') and o.name.endswith('_'+side)]
 for o in obs:
  vs,fs=ev(o);K=len(vs)//2;arr=np.array([tuple(x) for x in vs]);xcenter=sign*np.interp(arr[:,1],Y,CX)+side_shift;params=[]
  for scale in [1,1.10,1.20,1.30]:
   aw=arr.copy();aw[:,0]=xcenter+(aw[:,0]-xcenter)*scale
   for dz in [0,.003,.006,.009,.012,.015]:
    av=aw.copy();av[:,2]+=dz
    b=BVHTree.FromPolygons(av.tolist(),fs,all_triangles=True);count=len(bv.overlap(b))
    params.append((count,dz+(scale-1)*.048,dz,scale))
  best=min(params,key=lambda x:(x[0]>0,x[0],x[1]))
  count,cost,dz,scale=best
  ar=arr.copy();ar[:,0]=xcenter+(ar[:,0]-xcenter)*scale;ar[:,2]+=dz
  # Targeted vertical correction of the SAME shell with a smooth conservative surface deficit; no uniform 26mm lift.
  corrections=[]
  for i,p in enumerate(ar[:K]):
   # highest boot surface below the shaped plate's projection, bounded to avoid shaft spikes
   hit=bv.ray_cast(Vector((p[0],p[1],.163)),Vector((0,0,-1)),.163)[0]
   d=max(0,min(.020,hit.z+.004-(ar[i+K,2]))) if hit is not None else 0
   corrections.append(d)
  C=np.array(corrections).reshape(13,33)
  spread=np.zeros_like(C)
  for i in range(13):
   for j in range(33):
    spread[i,j]=np.max(C[max(0,i-1):min(13,i+2),max(0,j-2):min(33,j+3)])
  # Blend raised correction with neighborhood, preserve at least measured required clearance.
  S=(spread+np.pad(spread,((1,1),(1,1)),mode='edge')[0:13,1:34]+np.pad(spread,((1,1),(1,1)),mode='edge')[2:15,1:34])/3
  D=np.maximum(C,S*.89).ravel();ar[:K,2]+=D;ar[K:,2]+=D
  b=BVHTree.FromPolygons(ar.tolist(),fs,all_triangles=True);pair=len(bv.overlap(b))
  for i,p in enumerate(o.data.vertices):p.co=Vector(ar[i])
  report[o.name]={'initial_pairs':len(bv.overlap(BVHTree.FromPolygons(vs,fs,all_triangles=True))),'rigid_scale':scale,'uniform_lift_mm':dz*1000,'localized_max_mm':float(D.max()*1000),'remaining_pairs':pair}
(P/'toe-local-options.json').write_text(json.dumps(report,indent=2));bpy.context.view_layer.update();bpy.ops.wm.save_as_mainfile(filepath=str(P/'lower-v4-final-local.blend'))
