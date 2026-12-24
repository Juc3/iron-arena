import bpy,math,numpy as np,json,pathlib
from mathutils import Vector,Quaternion
root=pathlib.Path(__file__).resolve().parent
rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
body=bpy.data.objects['Marshal_Studio_ContinuousAnatomy'];body.hide_set(False)
maps=json.loads((root/'source-vertex-map.json').read_text())
obs=[bpy.data.objects[k] for k in ('Garment_Tunic','Garment_Trousers')]
def reset():
 for b in rig.pose.bones:b.rotation_mode='QUATERNION';b.rotation_quaternion=Quaternion()
 bpy.context.view_layer.update()
def rotate(name,axis,deg):
 b=rig.pose.bones[name];loc=b.bone.matrix_local.to_quaternion().inverted()@Vector(axis);b.rotation_quaternion=Quaternion(loc,math.radians(deg))
poses={'rest':[], 'stride':[('thigh_l',(1,0,0),-20),('calf_l',(1,0,0),25),('thigh_r',(1,0,0),15),('calf_r',(1,0,0),10),('upperarm_l',(1,0,0),15),('upperarm_r',(1,0,0),-15)], 'guard':[('upperarm_l',(0,1,0),-12),('upperarm_r',(0,1,0),12),('lowerarm_l',(1,0,0),-65),('lowerarm_r',(1,0,0),-45),('spine_02',(0,0,1),8)], 'crouch':[('thigh_l',(1,0,0),-40),('thigh_r',(1,0,0),-40),('calf_l',(1,0,0),65),('calf_r',(1,0,0),65),('spine_02',(1,0,0),22)]}
def ev(obj):
 v=obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.vertices;return np.array([p.co for p in v]),np.array([p.normal for p in v])
rest={o.name:ev(o)[0] for o in obs};data={}
for n,angles in poses.items():
 reset()
 for k,a,d in angles:rotate(k,a,d)
 bpy.context.view_layer.update()
 bv,bn=ev(body);data[n]={}
 for o in obs:
  v,normal=ev(o);source=np.array(maps[o.name]);count=len(set(source));source=source[:count]
  dif=v[:count]-bv[source];signed=np.sum(dif*bn[source],axis=1)
  e=np.array([x.vertices[:] for x in o.data.edges]);v0=rest[o.name];L0=np.linalg.norm(v0[e[:,0]]-v0[e[:,1]],axis=1);L1=np.linalg.norm(v[e[:,0]]-v[e[:,1]],axis=1);ratio=L1/np.maximum(L0,1e-8);mx=np.argsort(-ratio)[:5]
  data[n][o.name]={'outer_min_signed_m':float(signed.min()),'outer_inside_source_normal_count':int(np.sum(signed<-.001)),'edge_max_abs_change_m':float(np.max(abs(L1-L0))),'edge_top_ratio':[{'ratio':float(ratio[i]),'rest_mm':float(L0[i]*1000),'pose_mm':float(L1[i]*1000),'bind_midpoint':v0[e[i]].mean(0).tolist(),'rim':bool(np.any(e[i]>=count))}for i in mx]}
(root/'posed-correspondence-v2.json').write_text(json.dumps(data,indent=2));print(json.dumps(data))
