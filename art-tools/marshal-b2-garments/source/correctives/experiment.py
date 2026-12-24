import bpy,sys,pathlib,json,math,collections,hashlib,time
import numpy as np
from mathutils import Vector,Quaternion,Matrix
from mathutils.bvhtree import BVHTree
root=pathlib.Path(__file__).resolve().parent
bpy.ops.wm.open_mainfile(filepath=str(root.parent/'marshal-body-v6-studio/studio-body-v2.blend'),use_scripts=False)
rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE');pb=rig.pose.bones
body=next(o for o in bpy.context.scene.objects if 'ContinuousAnatomy' in o.name)
def update():bpy.context.view_layer.update()
def clear():
 for b in pb:b.matrix_basis=Matrix.Identity(4)
 update()
def align(name,worlddir):
 b=pb[name];want=Vector(worlddir).normalized();have=(b.tail-b.head).normalized()
 q=have.rotation_difference(want);m=b.matrix.copy();r=q.to_matrix().to_4x4()
 b.matrix=Matrix.Translation(b.head)@r@Matrix.Translation(-b.head)@m;update()
def vec(name):b=pb[name];return (b.tail-b.head).normalized()
forward=Vector((0,-1,0))
def perp(d,p):return (p-d*d.dot(p)).normalized()
def arm(s,out=13,fwd=0,flex=12):
 si=1 if s=='l' else -1;a=math.radians(out);f=math.radians(fwd)
 align('upperarm_'+s,(si*math.sin(a),-math.cos(a)*math.sin(f),-math.cos(a)*math.cos(f)))
 d=vec('upperarm_'+s);p=perp(d,forward);f=math.radians(flex);lo=math.cos(f)*d+math.sin(f)*p
 align('lowerarm_'+s,lo);align('hand_'+s,lo)
def leg(s,fwd=0,flex=4,out=0):
 si=1 if s=='l' else -1;a=math.radians(out);f=math.radians(fwd)
 align('thigh_'+s,(si*math.sin(a),-math.cos(a)*math.sin(f),-math.cos(a)*math.cos(f)))
 d=vec('thigh_'+s);p=perp(d,-forward);f=math.radians(flex);lo=math.cos(f)*d+math.sin(f)*p
 align('calf_'+s,lo);align('foot_'+s,(0,-.82,-.57))
poses={'bind':None,'relaxed':('relaxed',),'left_raise':('arm','l',50,25,25),'right_raise':('arm','r',50,25,25),'left_flex_60':('arm','l',25,25,60),'left_flex_90':('arm','l',25,25,90),'left_flex_120':('arm','l',35,25,120),'right_flex_90':('arm','r',25,25,90),'knee_45':('leg','l',30,45,4),'knee_90':('leg','l',55,90,4),'knee_115':('leg','l',65,115,4),'crouch':('crouch',),'stride':('stride',)}
def apply(k):
 clear();p=poses[k]
 if p is None:return
 for s in ['l','r']:arm(s)
 if p[0]=='arm':arm(*p[1:])
 elif p[0]=='leg':leg(*p[1:])
 elif p[0]=='crouch':
  for s in ['l','r']:leg(s,55,95,12);arm(s,25,33,45)
 elif p[0]=='stride':
  leg('l',31,17,2);leg('r',-18,35,2);arm('r',15,18,35);arm('l',15,-18,17)
body.data.calc_loop_triangles();F=np.array([t.vertices[:] for t in body.data.loop_triangles]);P=np.array([v.co for v in body.data.vertices]);E=np.array([e.vertices[:] for e in body.data.edges]);E0=np.linalg.norm(P[E[:,0]]-P[E[:,1]],axis=1);Fset=[set(t) for t in F]
def evaluate():
 update();ev=body.evaluated_get(bpy.context.evaluated_depsgraph_get());arr=np.zeros(len(P)*3,np.float32);ev.data.vertices.foreach_get('co',arr);return arr.reshape(-1,3)
def test(V):
 b=BVHTree.FromPolygons(V,F,all_triangles=True,epsilon=0)
 pairs=set((i,j) for i,j in b.overlap(b) if i<j and Fset[i].isdisjoint(Fset[j]))
 ratio=np.linalg.norm(V[E[:,0]]-V[E[:,1]],axis=1)/np.maximum(E0,1e-9)
 return pairs, [float(x) for x in np.quantile(ratio,[0,.01,.99,1])],int((ratio<.5).sum()),int((ratio>1.5).sum())
baseline,*_=test(P)
print('BASE',len(baseline),flush=True)
mod=body.modifiers[0]
# DQ plus a post-skin corrective smooth test. Whole mesh modifier limited to joints by vertex weight mask.
g=body.vertex_groups.new(name='corrective_test')
for i,co in enumerate(P):
 accum=0
 for name,rad in [('lowerarm_l',.12),('lowerarm_r',.12),('calf_l',.16),('calf_r',.16),('upperarm_l',.145),('upperarm_r',.145)]:
  d=np.linalg.norm(co-np.array(rig.data.bones[name].head_local));t=np.clip((1-d/rad)*2,0,1);accum=max(accum,t*t*(3-2*t))
 if accum>0:g.add([i],float(accum),'REPLACE')
m=body.modifiers.new('corrective smooth test','CORRECTIVE_SMOOTH');m.factor=.5;m.iterations=12;m.vertex_group=g.name;m.rest_source='ORCO';m.smooth_type='LENGTH_WEIGHTED'
m.show_viewport=False
for p in poses:
 apply(p)
 for dq,sm in [(False,False),(True,False),(False,True),(True,True)]:
  mod.use_deform_preserve_volume=dq;m.show_viewport=sm
  V=evaluate();pairs,ratio,lo,hi=test(V)
  print(p,dq,sm,len(pairs-baseline),np.round(ratio,3),lo,hi,flush=True)
