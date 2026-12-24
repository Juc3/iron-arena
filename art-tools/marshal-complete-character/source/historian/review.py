import bpy, pathlib, json, math, collections, numpy as np
from mathutils import Vector,Quaternion,Matrix
from mathutils.bvhtree import BVHTree
P=pathlib.Path(__file__).resolve().parent
bpy.ops.wm.open_mainfile(filepath=str(P/'historian-v1.blend'),use_scripts=False)
s=bpy.context.scene;r=next(o for o in s.objects if o.type=='ARMATURE')
hist=[o for o in s.objects if o.type=='MESH' and o.name.startswith('Character_Historian_')]
base=[o for o in s.objects if o.type=='MESH' and not o.name.startswith('Character_Historian_') and o.name!='Body_Inspection']
bpy.data.objects['Body_Inspection'].hide_render=True
for o in list(s.objects):
 if o.type in ['CAMERA','LIGHT']:bpy.data.objects.remove(o,do_unlink=True)
def reset():
 for b in r.pose.bones:b.matrix_basis=Matrix.Identity(4)
 bpy.context.view_layer.update()
def rotate(name,axis,deg):
 b=r.pose.bones[name];loc=b.bone.matrix_local.to_quaternion().inverted()@Vector(axis);b.rotation_mode='QUATERNION';b.rotation_quaternion=Quaternion(loc,math.radians(deg))
def build_aggregate(os):
 dg=bpy.context.evaluated_depsgraph_get();verts=[];faces=[];names=[]
 for o in os:
  e=o.evaluated_get(dg);me=e.to_mesh();me.calc_loop_triangles();n=len(verts)
  verts.extend([e.matrix_world@v.co for v in me.vertices]);faces.extend([tuple(n+i for i in f.vertices) for f in me.loop_triangles]);names.extend([o.name]*len(me.loop_triangles));e.to_mesh_clear()
 return BVHTree.FromPolygons(verts,faces,all_triangles=True),names
poses={'bind':[],'guard':[('upperarm_l',(0,1,0),-12),('upperarm_r',(0,1,0),12),('lowerarm_l',(1,0,0),-65),('lowerarm_r',(1,0,0),-45),('spine_02',(0,0,1),8)],'stride':[('thigh_l',(1,0,0),-20),('calf_l',(1,0,0),25),('thigh_r',(1,0,0),15),('calf_r',(1,0,0),10),('upperarm_l',(1,0,0),15),('upperarm_r',(1,0,0),-15)],'crouch':[('thigh_l',(1,0,0),-40),('thigh_r',(1,0,0),-40),('calf_l',(1,0,0),65),('calf_r',(1,0,0),65),('spine_02',(1,0,0),22)]}
result={}
for k,angles in poses.items():
 reset()
 for args in angles:rotate(*args)
 bpy.context.view_layer.update()
 b,bn=build_aggregate(base);h,hn=build_aggregate(hist)
 counts=collections.Counter((hn[j],bn[i]) for i,j in b.overlap(h))
 result[k]={'raw_cross_layer_pairs':sum(counts.values()),'contact_sources':[{'historian':a,'base':b,'pairs':n}for(a,b),n in counts.most_common()]}
 print('AUDIT',k,result[k],flush=True)
 del b,h,bn,hn
(P/'clearance-v1.json').write_text(json.dumps(result,indent=2))
reset()
s.world=bpy.data.worlds.new('Historian slate studio');s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.22,.25,.31,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.47
def area(n,loc,power,size,c):
 d=bpy.data.lights.new(n,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=c;o=bpy.data.objects.new(n,d);s.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,0,1))-o.location).to_track_quat('-Z','Y').to_euler()
area('Key',(-3,-4,4),620,4,(1,.91,.82));area('Fill',(3,-1,2),300,3,(.78,.87,1));area('Rim',(1,2,3),420,2,(1,.87,.75))
cd=bpy.data.cameras.new('cam');cd.type='ORTHO';c=bpy.data.objects.new('cam',cd);s.collection.objects.link(c);s.camera=c
s.render.engine='CYCLES';s.cycles.samples=8;s.cycles.use_denoising=False;s.render.resolution_x=560;s.render.resolution_y=700;s.render.resolution_percentage=100;s.view_settings.view_transform='AgX';s.render.image_settings.file_format='PNG'
for n,loc,target,scale in [('hero',(3,-5,1.55),(0,0,.93),2.1),('detail',(1.8,-3,1.25),(.07,-.12,1.01),.59),('front',(0,-5,1.1),(0,0,.93),2.1)]:
 c.location=loc;c.rotation_euler=(Vector(target)-c.location).to_track_quat('-Z','Y').to_euler();cd.ortho_scale=scale;s.render.filepath=str(P/(n+'-v1.png'));bpy.ops.render.render(write_still=True)
