import bpy, math,json
from pathlib import Path
from mathutils import Vector,Quaternion,Matrix
from mathutils.bvhtree import BVHTree
P=Path(__file__).parent;rig=bpy.data.objects['MarshalStudio53Rig'];scene=bpy.context.scene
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
 c.location=loc;c.rotation_euler=(Vector(target)-c.location).to_track_quat('-Z','Y').to_euler();cd.ortho_scale=scale;scene.render.filepath=str(P/('v2-'+name+'.png'));bpy.ops.render.render(write_still=True)

reports={}
for pose,angles in poses.items():
 reset()
 for k,a,d in angles:rotate(k,a,d)
 bpy.context.view_layer.update()
 reports[pose]=audit();(P/'clearance-v2.json').write_text(json.dumps(reports,indent=2))
 if pose=='neutral':
  render('hero',(2.7,-5,1.45));render('rear',(2.7,5,1.45));render('side',(5,0,1.4))
 elif pose in ('stride','crouch'):render(pose,(4,5,1.50))
