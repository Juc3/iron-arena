# Blender authoring-space rigid articulation verification: not a gameplay test.
import bpy, math, json
from mathutils import Vector
from pathlib import Path
rig=bpy.data.objects['MarshalRig']
bpy.context.view_layer.update()
rest={o.name:o.matrix_world.copy() for o in bpy.data.objects if o.type=='MESH' and o.get('marshal_source')}
bones=rig.pose.bones
names=[b.name for b in bones]
assert len(names)==15,names
result=[]
for bone_name in ('upper_arm.L','upper_arm.R','forearm.L','forearm.R','thigh.L','thigh.R','shin.L','shin.R','head'):
    b=bones[bone_name];b.rotation_mode='XYZ';b.rotation_euler.z=math.radians(15);bpy.context.view_layer.update()
    moved=[o for o in bpy.data.objects if o.name in rest and (o.matrix_world.translation-rest[o.name].translation).length>1e-5]
    permitted={b.name for b in [b,*b.children_recursive]}
    offenders=[o.name for o in moved if o.parent_bone not in permitted]
    intended=[o for o in moved if o.parent_bone==bone_name]
    assert len(intended)>0,(bone_name,'no children moved')
    assert not offenders,(bone_name,offenders)
    result.append({'bone':bone_name,'moved':len(moved),'own':len(intended),'unexpected':len(offenders)})
    b.rotation_euler.z=0;bpy.context.view_layer.update()
max_err=max((o.matrix_world.translation-rest[o.name].translation).length for o in bpy.data.objects if o.name in rest)
assert max_err<1e-5,max_err
print('RIG_CHECK',json.dumps({'bones':names,'tested':result,'maxRestRecoveryM':max_err,'note':'15 degree isolated rigid group checks, not full combat or cloth animation.'}))
