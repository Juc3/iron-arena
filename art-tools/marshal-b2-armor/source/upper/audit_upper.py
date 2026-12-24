import bpy,math,json,pathlib,numpy as np
from mathutils import Vector,Quaternion,Matrix
from mathutils.bvhtree import BVHTree
root=pathlib.Path(__file__).resolve().parent
rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE');tunic=bpy.data.objects['Garment_Tunic'];tunic.hide_set(False)
armor=[o for o in bpy.context.scene.objects if o.name.startswith(('Armor_Torso_','Armor_Shoulders_','Armor_Arms_')) and o.get('plate_thickness_mm',0)>0]
def reset():
 for b in rig.pose.bones:b.matrix_basis=Matrix.Identity(4)
 bpy.context.view_layer.update()
def rotate(name,axis,deg):
 b=rig.pose.bones[name];loc=b.bone.matrix_local.to_quaternion().inverted()@Vector(axis);b.rotation_mode='QUATERNION';b.rotation_quaternion=Quaternion(loc,math.radians(deg))
poses={'rest':[], 'guard':[('upperarm_l',(0,1,0),-12),('upperarm_r',(0,1,0),12),('lowerarm_l',(1,0,0),-65),('lowerarm_r',(1,0,0),-45),('spine_02',(0,0,1),8)],'stride':[('thigh_l',(1,0,0),-20),('calf_l',(1,0,0),25),('thigh_r',(1,0,0),15),('calf_r',(1,0,0),10),('upperarm_l',(1,0,0),15),('upperarm_r',(1,0,0),-15)],'crouch':[('thigh_l',(1,0,0),-40),('thigh_r',(1,0,0),-40),('calf_l',(1,0,0),65),('calf_r',(1,0,0),65),('spine_02',(1,0,0),22)]}
def evaluated(o):
 e=o.evaluated_get(bpy.context.evaluated_depsgraph_get())
 return [v.co.copy() for v in e.data.vertices],[tuple(p.vertices)for p in e.data.polygons]
report={}
for name,pp in poses.items():
 reset()
 for k,a,d in pp:rotate(k,a,d)
 bpy.context.view_layer.update()
 tv,tf=evaluated(tunic);tb=BVHTree.FromPolygons(tv,tf)
 rows={}
 for o in armor:
  v,f=evaluated(o);b=BVHTree.FromPolygons(v,f);over=b.overlap(tb)
  N=len(v)//2
  vals=[]
  for p in v[:N]:
   q,n,i,d=tb.find_nearest(p)
   vals.append((p-q).dot(n))
  vals=np.array(vals)
  rows[o.name]={'outer_vertices':N,'nearest_tunic_signed_min_m':float(vals.min()),'outer_negative_lt_3mm':int(np.sum(vals<-.003)),'plate_tunic_overlap_pairs':len(over)}
 report[name]=rows
(root/'upper-clearance-v1.json').write_text(json.dumps(report,indent=2))
for n,rows in report.items():
 print(n,[(k,round(v['nearest_tunic_signed_min_m'],3),v['outer_negative_lt_3mm'],v['plate_tunic_overlap_pairs'])for k,v in rows.items()])
