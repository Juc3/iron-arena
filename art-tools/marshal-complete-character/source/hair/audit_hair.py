import bpy,pathlib,json,math,numpy as np
from mathutils import Vector,Matrix,Quaternion
from mathutils.bvhtree import BVHTree
root=pathlib.Path(__file__).resolve().parent
rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE');hair=[o for o in bpy.context.scene.objects if o.name.startswith(('Character_Hair_','Character_Beard_'))]
body=bpy.data.objects['Body_Inspection'];body.hide_set(False)
collar=[o for o in bpy.context.scene.objects if o.name.startswith(('Armor_Torso_Gorget','Armor_Shoulders_Cap','Marshal_Regalia_Mantle_ShoulderFold'))]
eyes=[o for o in bpy.context.scene.objects if 'ScanEyeFixed' in o.name]
def reset():
 for b in rig.pose.bones:b.matrix_basis=Matrix.Identity(4)
 bpy.context.view_layer.update()
def rotate(name,axis,deg):
 b=rig.pose.bones[name];loc=b.bone.matrix_local.to_quaternion().inverted()@Vector(axis);b.rotation_mode='QUATERNION';b.rotation_quaternion=Quaternion(loc,math.radians(deg))
def get(o):
 e=o.evaluated_get(bpy.context.evaluated_depsgraph_get())
 v=[p.co.copy()for p in e.data.vertices];f=[tuple(p.vertices)for p in e.data.polygons]
 return v,f
def tree(o):
 v,f=get(o);return BVHTree.FromPolygons(v,f)
events={'rest':[],'turn_left':[('head',(0,0,1),28),('neck_01',(1,0,0),-10)],'turn_right':[('head',(0,0,1),-28),('neck_01',(1,0,0),-10)],'look_down':[('head',(1,0,0),18),('neck_01',(1,0,0),12)],'look_up':[('head',(1,0,0),-20),('neck_01',(1,0,0),-8)]}
report={}
for pose,acts in events.items():
 reset()
 for k,a,d in acts:rotate(k,a,d)
 bpy.context.view_layer.update()
 cv={o.name:tree(o)for o in collar};ev={o.name:tree(o)for o in eyes}
 bv,bf=get(body);bt=BVHTree.FromPolygons(bv,[f for f in bf if max(bv[i].z for i in f)>1.57])
 rows={}
 for o in hair:
  vv,ff=get(o);ht=BVHTree.FromPolygons(vv,ff)
  # Body root crossings are intentional. Quantify but don't conflate with clothing collisions.
  vals=[]
  for p in vv:
   q,n,_,d=bt.find_nearest(p)
   vals.append((p-q).dot(n))
  vals=np.array(vals)
  rows[o.name]={'eye_pairs':{k:len(ht.overlap(t))for k,t in ev.items()},'armor_pairs':{k:len(ht.overlap(t))for k,t in cv.items()},'source_skin_negative_gt_2mm':int(np.sum(vals<-.002)),'source_nearest_signed_min_m':float(vals.min()),'rigid_weight_error':max(abs(sum(g.weight for g in v.groups)-1)for v in o.data.vertices),'head_only':all(len(v.groups)==1 and o.vertex_groups[v.groups[0].group].name=='head'for v in o.data.vertices)}
 report[pose]=rows
(root/'hair-v2-clearance.json').write_text(json.dumps(report,indent=2))
for p,rows in report.items():
 print(p,[(k,sum(r['eye_pairs'].values()),sum(r['armor_pairs'].values()),r['source_skin_negative_gt_2mm'])for k,r in rows.items()])
