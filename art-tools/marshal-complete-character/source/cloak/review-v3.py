import bpy, math,json
from pathlib import Path
from mathutils import Vector,Quaternion,Matrix
from mathutils.bvhtree import BVHTree
P=Path(__file__).parent;rig=bpy.data.objects['MarshalStudio53Rig'];pb=rig.pose.bones;scene=bpy.context.scene
cloak=[o for o in bpy.data.objects if o.name.startswith('Character_Cloak_')]
under=[o for o in bpy.data.objects if o.type=='MESH' and not o.name.startswith(('Character_Cloak_','Marshal_Regalia_Mantle_')) and o.name!='Body_Inspection']
def evalmesh(o):
 e=o.evaluated_get(bpy.context.evaluated_depsgraph_get());me=e.to_mesh();me.calc_loop_triangles();v=[e.matrix_world@x.co for x in me.vertices];f=[tuple(t.vertices) for t in me.loop_triangles];e.to_mesh_clear();return v,f
def bvh(o):
 v,f=evalmesh(o);return BVHTree.FromPolygons(v,f,all_triangles=True)
def reset():
 for b in rig.pose.bones:b.matrix_basis=Matrix.Identity(4)
 bpy.context.view_layer.update()
def rotate(name,axis,deg):
 b=rig.pose.bones[name];loc=b.bone.matrix_local.to_quaternion().inverted()@Vector(axis);b.rotation_mode='QUATERNION';b.rotation_quaternion=Quaternion(loc,math.radians(deg))
poses={'neutral':[],'stride':[('thigh_l',(1,0,0),-22),('thigh_r',(1,0,0),22),('calf_l',(1,0,0),28),('calf_r',(1,0,0),12),('foot_l',(1,0,0),-18),('spine_02',(0,0,1),6)],'crouch':[('thigh_l',(1,0,0),-35),('thigh_r',(1,0,0),-35),('calf_l',(1,0,0),56),('calf_r',(1,0,0),56),('spine_02',(1,0,0),18)],'guard':[('upperarm_l',(0,1,0),-12),('upperarm_r',(0,1,0),12),('lowerarm_l',(1,0,0),-65),('lowerarm_r',(1,0,0),-45),('spine_02',(0,0,1),8)]}
def audit():
 # Single collider plus per-triangle source mapping drastically reduces memory footprint.
 import gc,collections
 vs=[];fs=[];labels=[]
 for ob in under:
  v,f=evalmesh(ob);delta=len(vs);vs+=v;fs.extend([tuple(i+delta for i in tri) for tri in f]);labels.extend([ob.name]*len(f))
 collider=BVHTree.FromPolygons(vs,fs,all_triangles=True);del vs,fs;gc.collect()
 d={}
 for ob in cloak:
  v,f=evalmesh(ob);b=BVHTree.FromPolygons(v,f,all_triangles=True);contacts=b.overlap(collider)
  counts=collections.Counter(labels[i] for _,i in contacts)
  d[ob.name]={'outer_contacts':dict(counts),'minZ':min(p.z for p in v)}
  del v,f,b,contacts;gc.collect()
 return d
scene.world=bpy.data.worlds.new('Dusk studio');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.20,.23,.29,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.50
def light(name,loc,p,size,c):
 d=bpy.data.lights.new(name,'AREA');d.energy=p;d.shape='DISK';d.size=size;d.color=c;o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,0,.98))-o.location).to_track_quat('-Z','Y').to_euler()
light('Key',(-3,-4,4),680,3.5,(1,.91,.78));light('Cool fill',(3,-1,2),300,3,(.68,.80,1));light('Rim',(1,3,3.3),620,2.6,(1,.84,.64));light('Rear fill',(-2,4,2.7),440,3.5,(.70,.83,1))
cd=bpy.data.cameras.new('Preview');cd.type='ORTHO';cd.ortho_scale=2.15;c=bpy.data.objects.new('Preview',cd);scene.collection.objects.link(c);scene.camera=c
scene.render.engine='CYCLES';scene.cycles.samples=6;scene.cycles.use_denoising=False;scene.render.resolution_x=580;scene.render.resolution_y=760;scene.render.resolution_percentage=100;scene.view_settings.view_transform='AgX';scene.render.image_settings.file_format='PNG'
def render(name,loc,target=(0,0,.93),scale=2.10):
 c.location=loc;c.rotation_euler=(Vector(target)-c.location).to_track_quat('-Z','Y').to_euler();cd.ortho_scale=scale;scene.render.filepath=str(P/('v3-'+name+'.png'));bpy.ops.render.render(write_still=True)

def update():bpy.context.view_layer.update()
def reset():
 for b in pb:b.matrix_basis=Matrix.Identity(4)
 update()
def wh(n):return rig.matrix_world@pb[n].head
def chain(a,b):return (wh(b)-wh(a)).normalized()
def perp(d,p):
 d=Vector(d).normalized();q=Vector(p)-d*d.dot(Vector(p));return q.normalized()
def aim(a,b,target):
 z=pb[a];cur=wh(b)-wh(a);q=cur.normalized().rotation_difference(Vector(target).normalized());m=z.matrix.copy();z.matrix=Matrix.Translation(z.head)@q.to_matrix().to_4x4()@Matrix.Translation(-z.head)@m;update()
def cv(v):x,y,z=v;return Vector((x,-z,y))
def arm(s,t,ang):
 a,b,c='upperarm_'+s,'lowerarm_'+s,'hand_'+s;t=cv(t).normalized();aim(a,b,t);p=perp(t,(0,-1,0));q=math.radians(ang);aim(b,c,t*math.cos(q)+p*math.sin(q))
def leg(s,t,ang,foot):
 a,b,c,d='thigh_'+s,'calf_'+s,'foot_'+s,'ball_'+s;t=cv(t).normalized();aim(a,b,t);p=perp(t,(0,1,0));q=math.radians(ang);aim(b,c,t*math.cos(q)+p*math.sin(q));aim(c,d,foot)
def viewer_pose(name):
 reset();feet={s:chain('foot_'+s,'ball_'+s) for s in 'lr'}
 if name=='stride_R':
  leg('l',(.04,-.94,.36),22,feet['l']);leg('r',(-.04,-.96,-.28),22,feet['r']);arm('l',(.28,-.94,-.18),34);arm('r',(-.28,-.93,.25),40)
 elif name=='stride_L':
  leg('r',(-.04,-.94,.36),22,feet['r']);leg('l',(.04,-.96,-.28),22,feet['l']);arm('r',(-.28,-.94,-.18),34);arm('l',(.28,-.93,.25),40)
 elif name=='crouch':
  leg('l',(.13,-.85,.47),56,feet['l']);leg('r',(-.13,-.85,.47),56,feet['r']);aim('spine_01','spine_02',cv((0,.96,.24)));arm('l',(.35,-.89,.30),47);arm('r',(-.35,-.89,.30),47)
def authored_pose(name,stress=False):
 reset()
 if name.startswith('stride'):
  A='l' if name=='stride_R' else 'r';B='r' if A=='l' else 'l'
  values=[('thigh_'+A,(1,0,0),-22),('thigh_'+B,(1,0,0),22),('calf_'+A,(1,0,0),28),('calf_'+B,(1,0,0),12),('foot_'+A,(1,0,0),-18),('spine_02',(0,0,1),6)]
 else:values=[('thigh_l',(1,0,0),-40),('thigh_r',(1,0,0),-40),('calf_l',(1,0,0),65),('calf_r',(1,0,0),65),('spine_02',(1,0,0),22)]
 for n,axis,deg in values:
  b=pb[n];loc=b.bone.matrix_local.to_quaternion().inverted()@Vector(axis);b.rotation_mode='QUATERNION';b.rotation_quaternion=Quaternion(loc,math.radians(deg))
 update()

tests=[('neutral',None,None),('viewer_stride_R',viewer_pose,'stride_R'),('viewer_stride_L',viewer_pose,'stride_L'),('viewer_crouch',viewer_pose,'crouch'),('authored_stride_R',authored_pose,'stride_R'),('authored_crouch',authored_pose,'crouch')]
report={}
def zero_keys():
 for o in cloak:
  if o.data.shape_keys:
   for k in o.data.shape_keys.key_blocks:
    if k.name!='Basis':k.value=0
for name,func,param in tests:
 zero_keys();reset()
 if func:func(param)
 key={'stride_R':'CloakStride_R','stride_L':'CloakStride_L','crouch':'CloakCrouch'}.get(param)
 if key:
  for o in cloak:
   if o.data.shape_keys and key in o.data.shape_keys.key_blocks:o.data.shape_keys.key_blocks[key].value=1
 bpy.context.view_layer.update()
 report[name]=audit();(P/'clearance-v3.json').write_text(json.dumps(report,indent=2))
# only render representative actual viewer pose and neutral for CPU
for name,func,param,loc in [('neutral-side',None,None,(5,0,1.4)),('neutral-hero',None,None,(2.7,-5,1.45)),('neutral-rear',None,None,(2.7,5,1.45)),('viewer-stride',viewer_pose,'stride_R',(4,5,1.5)),('viewer-crouch',viewer_pose,'crouch',(4,5,1.5))]:
 zero_keys();reset()
 if func:func(param)
 key={'stride_R':'CloakStride_R','crouch':'CloakCrouch'}.get(param)
 if key:
  for o in cloak:
   if o.data.shape_keys and key in o.data.shape_keys.key_blocks:o.data.shape_keys.key_blocks[key].value=1
 bpy.context.view_layer.update();render(name,loc)
