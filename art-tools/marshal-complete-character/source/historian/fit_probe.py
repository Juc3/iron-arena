import bpy,pathlib,json,math,collections,numpy as np
from mathutils import Vector,Quaternion,Matrix
from mathutils.bvhtree import BVHTree
P=pathlib.Path(__file__).resolve().parent
bpy.ops.wm.open_mainfile(filepath=str(P/'historian-v1.blend'),use_scripts=False)
s=bpy.context.scene;r=next(o for o in s.objects if o.type=='ARMATURE')
hist=[o for o in s.objects if o.type=='MESH' and o.name.startswith('Character_Historian_')]
base=[o for o in s.objects if o.type=='MESH' and not o.name.startswith('Character_Historian_') and o.name!='Body_Inspection']
book=[o for o in hist if '_Tome_' in o.name];pouches=[o for o in hist if '_Pouch_' in o.name];other=[o for o in hist if o not in book+pouches]
def reset():
 for b in r.pose.bones:b.matrix_basis=Matrix.Identity(4)
 bpy.context.view_layer.update()
def rotate(name,axis,deg):
 b=r.pose.bones[name];loc=b.bone.matrix_local.to_quaternion().inverted()@Vector(axis);b.rotation_mode='QUATERNION';b.rotation_quaternion=Quaternion(loc,math.radians(deg))
def aggregate(os):
 dg=bpy.context.evaluated_depsgraph_get();verts=[];faces=[]
 for o in os:
  e=o.evaluated_get(dg);me=e.to_mesh();me.calc_loop_triangles();n=len(verts)
  verts.extend([e.matrix_world@v.co for v in me.vertices]);faces.extend([tuple(n+i for i in f.vertices) for f in me.loop_triangles]);e.to_mesh_clear()
 return verts,faces
def rest(os):
 v=[];f=[]
 for o in os:
  me=o.data;me.calc_loop_triangles();n=len(v);v.extend([o.matrix_world@x.co for x in me.vertices]);f.extend([tuple(n+i for i in t.vertices) for t in me.loop_triangles])
 return v,f
bv,bf=rest(book);pv,pf=rest(pouches)
def transformed(vertices,face,bone,dy,dz,dx=0):
 b=r.pose.bones[bone];matrix=b.matrix@b.bone.matrix_local.inverted();d=Vector((dx,dy,dz));v=[matrix@(x+d)for x in vertices]
 return BVHTree.FromPolygons(v,face,all_triangles=True)
poses={'bind':[],'guard':[('upperarm_l',(0,1,0),-12),('upperarm_r',(0,1,0),12),('lowerarm_l',(1,0,0),-65),('lowerarm_r',(1,0,0),-45),('spine_02',(0,0,1),8)],'stride':[('thigh_l',(1,0,0),-20),('calf_l',(1,0,0),25),('thigh_r',(1,0,0),15),('calf_r',(1,0,0),10),('upperarm_l',(1,0,0),15),('upperarm_r',(1,0,0),-15)],'crouch':[('thigh_l',(1,0,0),-40),('thigh_r',(1,0,0),-40),('calf_l',(1,0,0),65),('calf_r',(1,0,0),65),('spine_02',(1,0,0),22)]}
candidates=[('pelvis',0,0,0),('pelvis',-.035,.06,0),('pelvis',-.05,.065,0),('pelvis',-.065,.07,0),('pelvis',-.05,.085,.015),('pelvis',-.075,.09,0),('thigh_l',0,0,0),('thigh_l',-.025,.015,0),('thigh_l',-.045,.02,0),('thigh_l',-.02,.025,.02)]
pouch=[('pelvis',0,0,0),('pelvis',-.025,.025,0),('pelvis',-.035,.045,0),('pelvis',-.045,.045,0)]
results={}
for k,angles in poses.items():
 reset()
 for args in angles:rotate(*args)
 bpy.context.view_layer.update();v,f=aggregate(base);bb=BVHTree.FromPolygons(v,f,all_triangles=True);del v,f
 rb=[len(bb.overlap(transformed(bv,bf,*q)))for q in candidates];rp=[len(bb.overlap(transformed(pv,pf,*q)))for q in pouch]
 results[k]={'book':rb,'pouch':rp};print(k,rb,rp,flush=True);del bb
(P/'fit-probe.json').write_text(json.dumps({'book_options':candidates,'pouch_options':pouch,'poses':results},indent=2))
