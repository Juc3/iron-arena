import bpy,json,pathlib,numpy as np,sys,math
from mathutils import Vector,Matrix,Quaternion
from mathutils.bvhtree import BVHTree
P=pathlib.Path(__file__).resolve().parent
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
tag=args[0];headname=args[1] if len(args)>1 else 'Body_Inspection'
head=bpy.data.objects[headname]
objs=[o for o in bpy.context.scene.objects if o.name.startswith(('Character_Hair_V10_','Character_Beard_V10_'))]
rig=next((o for o in bpy.context.scene.objects if o.type=='ARMATURE'),None)
eyes=[o for o in bpy.context.scene.objects if o.type=='MESH' and ('Eyes' in o.name or 'ScanEyeFixed' in o.name)]
collar=[o for o in bpy.context.scene.objects if o.type=='MESH' and o.name.startswith(('Armor_Torso_Gorget','Armor_Shoulders_Cap','Marshal_Regalia_Mantle_ShoulderFold'))]
def reset():
 if rig:
  for b in rig.pose.bones:b.matrix_basis=Matrix.Identity(4)
  bpy.context.view_layer.update()
def rotate(name,axis,deg):
 b=rig.pose.bones[name];loc=b.bone.matrix_local.to_quaternion().inverted()@Vector(axis);b.rotation_mode='QUATERNION';b.rotation_quaternion=Quaternion(loc,math.radians(deg))
def ev(o):
 o.hide_set(False);r=o.evaluated_get(bpy.context.evaluated_depsgraph_get());return [r.matrix_world@v.co for v in r.data.vertices],[tuple(f.vertices)for f in r.data.polygons]
def tree(o):
 v,f=ev(o);return BVHTree.FromPolygons(v,f)
poses={'neutral':[],'yaw_left':[('head',(0,0,1),28),('neck_01',(1,0,0),-10)],'yaw_right':[('head',(0,0,1),-28),('neck_01',(1,0,0),-10)],'down':[('head',(1,0,0),18),('neck_01',(1,0,0),12)],'up':[('head',(1,0,0),-20),('neck_01',(1,0,0),-8)]}
report={}
for pose,angles in poses.items():
 reset()
 if rig:
  for n,a,deg in angles:rotate(n,a,deg)
  bpy.context.view_layer.update()
 ht=tree(head);et={o.name:tree(o)for o in eyes};ct={o.name:tree(o)for o in collar}
 row={}
 for o in objs:
  v,f=ev(o);ft=BVHTree.FromPolygons(v,f)
  # Roots intersect skin intentionally; inspect penetration amount, not raw
  # root contact pair count as all root strands are physically anchored.
  signed=[]
  for p in v[::3]:
   q,n,i,d=ht.find_nearest(p)
   if q is not None:signed.append((p-q).dot(n))
  signed=np.asarray(signed)
  row[o.name]={'outer_fiber_sample_points':len(signed),'skin_signed_min_m':float(signed.min()),'skin_inside_2mm':int(np.sum(signed<-.002)),'eyes_pairs':{k:len(ft.overlap(t))for k,t in et.items()},'collar_pairs':{k:len(ft.overlap(t))for k,t in ct.items()}}
 report[pose]=row
(P/(tag+'-audit.json')).write_text(json.dumps(report,indent=2))
for pose,row in report.items():print(pose,[(n,x['skin_inside_2mm'],sum(x['eyes_pairs'].values()),sum(x['collar_pairs'].values()))for n,x in row.items()])
