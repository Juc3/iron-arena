import bpy, math,json,numpy as np
from pathlib import Path
from mathutils import Vector,Quaternion,Matrix
from mathutils.bvhtree import BVHTree
P=Path(__file__).parent;rig=bpy.data.objects['MarshalStudio53Rig'];scene=bpy.context.scene
armor=[o for o in bpy.data.objects if o.name.startswith('Armor_Lower_')]
inner=[o for o in bpy.data.objects if o.name=='Garment_Trousers' or o.name.startswith('Marshal_Regalia_Boots_')]
others=[o for o in bpy.data.objects if o.name.startswith(('Marshal_Regalia_Belt','Marshal_Regalia_Mantle')) or o.name=='Garment_Tunic']
def evaluate(ob):
 e=ob.evaluated_get(bpy.context.evaluated_depsgraph_get());me=e.to_mesh();me.calc_loop_triangles()
 v=[e.matrix_world@x.co for x in me.vertices];f=[tuple(t.vertices) for t in me.loop_triangles];e.to_mesh_clear();return v,f
def bvh(ob):
 v,f=evaluate(ob);return BVHTree.FromPolygons(v,f,all_triangles=True)
def audit():
 bb={o.name:bvh(o) for o in inner+others};ab={o.name:bvh(o) for o in armor};report={}
 for o in armor:
  bv=ab[o.name];m={k:len(bv.overlap(b)) for k,b in bb.items()};p={k:len(bv.overlap(b)) for k,b in ab.items() if k>o.name}
  report[o.name]={'garment_overlap_pairs':{k:v for k,v in m.items() if v},'other_armor_overlap_pairs':{k:v for k,v in p.items() if v}}
 return report
def reset():
 for b in rig.pose.bones:b.matrix_basis=Matrix.Identity(4)
 bpy.context.view_layer.update()
def rotate(name,axis,deg):
 b=rig.pose.bones[name];loc=b.bone.matrix_local.to_quaternion().inverted()@Vector(axis);b.rotation_mode='QUATERNION';b.rotation_quaternion=Quaternion(loc,math.radians(deg))
scene.world=bpy.data.worlds.new('Warm/cool dark studio');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.3,.32,.38,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.5
def area(name,loc,power,size,color):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=color;o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,0,.65))-o.location).to_track_quat('-Z','Y').to_euler()
area('Key',(-3,-4,3),650,3.5,(1,.87,.70));area('Fill',(3,-2,2),430,3,(.78,.87,1));area('Rim',(1,3,2.6),520,2.3,(1,.82,.61))
cd=bpy.data.cameras.new('Lower camera');cd.type='ORTHO';c=bpy.data.objects.new('Lower camera',cd);scene.collection.objects.link(c);scene.camera=c
scene.render.engine='CYCLES';scene.cycles.samples=8;scene.cycles.use_denoising=False;scene.render.resolution_x=640;scene.render.resolution_y=700;scene.render.resolution_percentage=100;scene.view_settings.view_transform='AgX';scene.render.image_settings.file_format='PNG'
def render(name,loc,target=(0,0,.57),scale=1.30):
 c.location=loc;c.rotation_euler=(Vector(target)-c.location).to_track_quat('-Z','Y').to_euler();cd.ortho_scale=scale
 scene.render.filepath=str(P/('v2-'+name+'.png'));bpy.ops.render.render(write_still=True)
reports={}
for pose,angles in {'neutral':[],'stride':[('thigh_l',(1,0,0),-28),('thigh_r',(1,0,0),23),('calf_l',(1,0,0),42),('calf_r',(1,0,0),16),('foot_l',(1,0,0),-18),('ball_l',(1,0,0),12)],'crouch':[('thigh_l',(1,0,0),-40),('thigh_r',(1,0,0),-40),('calf_l',(1,0,0),65),('calf_r',(1,0,0),65),('spine_02',(1,0,0),22)]}.items():
 reset()
 for k,a,d in angles:rotate(k,a,d)
 bpy.context.view_layer.update()
 reports[pose]=audit();(P/'clearance-v2.json').write_text(json.dumps(reports,indent=2))
 render(pose,(2.7,-5,1.2))
 if pose=='neutral':render('neutral-front',(0,-5,.57));render('neutral-side',(5,0,.67))
