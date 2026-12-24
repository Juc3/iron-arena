"""Research-only: complete public-domain MakeHuman body + supplied game-engine weights.
No live Iron Arena assets modified. Not character art and not a production rig.
"""
import bpy,json,collections,math,pathlib,sys,gzip,os
from mathutils import Vector,Quaternion
from math import radians
root=pathlib.Path(__file__).resolve().parent
src=root/'base.obj'
R=json.loads((root/'rig.game_engine.json').read_text())
W=json.loads((root/'weights.game_engine.json').read_text())['weights']
bpy.ops.wm.read_factory_settings(use_empty=True)
verts=[];uvs=[];body=[];groups=collections.defaultdict(set);grp=None
for line in src.read_text().splitlines():
 t=line.split()
 if not t:continue
 if t[0]=='v':verts.append(Vector(tuple(map(float,t[1:4]))))
 elif t[0]=='vt':uvs.append(tuple(map(float,t[1:3])))
 elif t[0]=='g':grp=t[1]
 elif t[0]=='f':
  face=[tuple(int(x)-1 if x else -1 for x in i.split('/')) for i in t[1:]]
  groups[grp].update(x[0] for x in face)
  if grp=='body':body.append(face)
variant=os.getenv('MPFB_PROBE_VARIANT','neutral')
if variant=='old-male':
    with gzip.open(root/'caucasian-male-old.target.gz','rt') as target:
        for l in target:
            i,x,y,z=l.split();verts[int(i)]+=Vector((float(x),float(y),float(z)))
used=sorted(groups['body']); reindex={i:n for n,i in enumerate(used)}
floor=min(verts[i].y for i in used)
def conv(v):return Vector((v.x,-v.z,v.y-floor))*.1
def endpoint(d):
 ids=groups[d['cube_name']] if d['strategy']=='CUBE' else d['vertex_indices']
 if not ids:raise ValueError(d)
 return conv(sum((verts[i] for i in ids),Vector())/len(ids))
arm=bpy.data.armatures.new('SourceGameRig');rig=bpy.data.objects.new('SourceGameRig',arm);bpy.context.collection.objects.link(rig);bpy.context.view_layer.objects.active=rig;rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
for k,v in R.items():
 b=arm.edit_bones.new(k);b.head=endpoint(v['head']);b.tail=endpoint(v['tail']);b.roll=v['roll'];b.use_deform=(k!='Root')
 if b.length<1e-6:raise ValueError(k)
for k,v in R.items():
 b=arm.edit_bones[k]
 if v['parent']:b.parent=arm.edit_bones[v['parent']];b.use_connect=v['use_connect']
bpy.ops.object.mode_set(mode='OBJECT')
mesh=bpy.data.meshes.new('ContinuousBody');mesh.from_pydata([conv(verts[i]) for i in used],[],[[reindex[x[0]] for x in face] for face in body]);mesh.update()
assert len(mesh.polygons)==len(body)
lay=mesh.uv_layers.new(name='UVMap')
for poly,face in zip(mesh.polygons,body):
 poly.use_smooth=True
 for li,x in zip(poly.loop_indices,face):
  if len(x)>1 and x[1]>=0:lay.data[li].uv=uvs[x[1]]
bodyobj=bpy.data.objects.new('ContinuousBody_FullWeights',mesh);bpy.context.collection.objects.link(bodyobj)
acc=collections.defaultdict(list)
for name,ws in W.items():
 for idx,w in ws:
  if idx in reindex and w>0:acc[reindex[idx]].append((name,w))
def setup_weights(o,limit):
 for name in W: o.vertex_groups.new(name=name)
 for vi,items in acc.items():
  vals=sorted(items,key=lambda item:-item[1])[:limit];s=sum(w for _,w in vals)
  for name,w in vals:o.vertex_groups[name].add([vi],w/s,'REPLACE')
 m=o.modifiers.new('Deform','ARMATURE');m.object=rig;m.use_deform_preserve_volume=False
 o.parent=rig
setup_weights(bodyobj,99)
top=bodyobj.copy();top.data=mesh.copy();top.name='ContinuousBody_Top4';bpy.context.collection.objects.link(top);top.vertex_groups.clear();top.modifiers.clear();setup_weights(top,4)
def evaluated(o):
 bpy.context.view_layer.update()
 e=o.evaluated_get(bpy.context.evaluated_depsgraph_get())
 return [v.co.copy() for v in e.data.vertices]
original=[v.co.copy() for v in mesh.vertices]
def clear():
 for b in rig.pose.bones:b.rotation_mode='QUATERNION';b.rotation_quaternion=Quaternion()
def bend(k,axis,deg):
 # axis defined in armature rest space, converted to local bone frame
 b=rig.pose.bones[k];local=b.bone.matrix_local.to_quaternion().inverted()@Vector(axis)
 b.rotation_quaternion=Quaternion(local,radians(deg))
tests={
 'none':[],
 'left_elbow_60':[('lowerarm_l',(0,0,1),60)],
 'left_elbow_100':[('lowerarm_l',(0,0,1),100)],
 'right_knee_90':[('calf_r',(1,0,0),90)],
 'squat_diagnostic':[('thigh_l',(1,0,0),-55),('calf_l',(1,0,0),95),('thigh_r',(1,0,0),-55),('calf_r',(1,0,0),95),('spine_01',(1,0,0),25)],
 'shoulder_elbow_twist':[('upperarm_l',(0,1,0),45),('lowerarm_l',(0,0,1),75),('spine_02',(0,0,1),25)]
}
results={}
for name, poses in tests.items():
 clear()
 for p in poses:bend(*p)
 a=evaluated(bodyobj);b=evaluated(top)
 delta=[(x-y).length for x,y in zip(a,b)]
 motion=[(x-y).length for x,y in zip(original,a)]
 results[name]={'max_top4_diff_m':max(delta),'mean_top4_diff_m':sum(delta)/len(delta),'max_moved_m':max(motion),'nan':sum(not all(math.isfinite(t) for t in v) for v in b)}
clear()
# Rig plus 4-weight body only; no external rig scripts need execution.
bpy.ops.object.select_all(action='DESELECT');rig.select_set(True);top.select_set(True);bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=str(root/('mpfb-body-rig-probe.glb' if variant=='neutral' else 'mpfb-old-male-rig-probe.glb')),export_format='GLB',use_selection=True,export_animations=False,export_yup=True)
report={'variant':variant,'vertices':len(used),'faces':len(body),'triangles':sum(len(f)-2 for f in body),'rig_bones':len(R),'all_weighted':len(acc)==len(used),'height_m':max(v.z for v in original),'pose_checks':results,'note':'Diagnostic rotations, not authored combat poses, not a visual quality approval; no armor or actual game changes.'}
(root/('mpfb-probe.json' if variant=='neutral' else 'mpfb-old-male-probe.json')).write_text(json.dumps(report,indent=2))
print('RESEARCH',json.dumps(report),flush=True)
