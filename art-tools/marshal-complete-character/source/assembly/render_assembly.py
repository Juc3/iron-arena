import bpy,sys,json,pathlib,math
from mathutils import Vector,Quaternion,Matrix
P=pathlib.Path(__file__).resolve().parent
isglb='--glb' in sys.argv
if isglb:
 bpy.ops.wm.read_factory_settings(use_empty=True)
 bpy.ops.import_scene.gltf(filepath=str(P/'marshal-complete-v9.glb'))
else:bpy.ops.wm.open_mainfile(filepath=str(P/('preliminary.blend' if '--preview' in sys.argv else 'marshal-complete-v9.blend')),load_ui=False,use_scripts=False)
scene=bpy.context.scene
rig=next(o for o in scene.objects if o.type=='ARMATURE')
scene.world=bpy.data.worlds.new('Dark slate studio');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.22,.25,.31,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.47
def area(name,loc,power,size,color):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=color;o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,0,.98))-o.location).to_track_quat('-Z','Y').to_euler()
area('Key',(-3,-4,4),620,4,(1,.91,.82));area('Fill',(3,-1,2),300,3,(.78,.87,1));area('Rim',(1,2,3),420,2,(1,.87,.75))
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.008));plane=bpy.context.object;m=bpy.data.materials.new('Studio floor');m.diffuse_color=(.045,.05,.058,1);plane.data.materials.append(m)
cd=bpy.data.cameras.new('camera');cd.type='ORTHO';cd.ortho_scale=2.2;c=bpy.data.objects.new('camera',cd);scene.collection.objects.link(c);scene.camera=c
scene.render.engine='CYCLES';scene.cycles.samples=10;scene.cycles.use_denoising=False;scene.render.resolution_x=600;scene.render.resolution_y=800;scene.render.resolution_percentage=100;scene.view_settings.view_transform='AgX';scene.render.image_settings.file_format='PNG'
def render(name,loc,target=(0,0,.93),scale=2.12,px=(520,720)):
 c.location=loc;c.rotation_euler=(Vector(target)-c.location).to_track_quat('-Z','Y').to_euler();cd.ortho_scale=scale;scene.render.resolution_x=px[0];scene.render.resolution_y=px[1]
 scene.render.filepath=str(P/(('final-glb-' if isglb else ('preliminary-' if '--preview' in sys.argv else 'final-'))+name+'.png'));bpy.ops.render.render(write_still=True)
def reset():
 for b in rig.pose.bones:b.matrix_basis=Matrix.Identity(4)
 bpy.context.view_layer.update()
def rotate(name,axis,deg):
 b=rig.pose.bones[name];loc=b.bone.matrix_local.to_quaternion().inverted()@Vector(axis);b.rotation_mode='QUATERNION';b.rotation_quaternion=Quaternion(loc,math.radians(deg))
def show(clothed):
 for o in scene.objects:
  if o.type!='MESH':continue
  group=o.get('assembly_module') or ('inspection' if o.name=='Body_Inspection' else ('clothed' if o.name=='Body_ClothedSkin' else ('regalia' if o.name.startswith(('Garment_','Marshal_Regalia_','Armor_','Character_')) else None)))
  if group=='inspection':v=clothed
  elif group and group!='eyes':v=not clothed
  else:continue
  o.hide_render=v;o.hide_set(v)

show(True);scene.cycles.samples=14;render('portrait-front',(0,-5,1.65),target=(0,0,1.65),scale=.49,px=(580,720));render('portrait',(1.5,-5,1.9),target=(0,0,1.65),scale=.51,px=(580,720));scene.cycles.samples=10;render('complete-back',(0,5,.93));render('complete-front',(0,-5,.93));render('complete-hero',(3,-5,1.55))
if '--preview' in sys.argv or '--neutral-only' in sys.argv:sys.exit(0)
for pose,angles in {'guard':[('upperarm_l',(0,1,0),-12),('upperarm_r',(0,1,0),12),('lowerarm_l',(1,0,0),-65),('lowerarm_r',(1,0,0),-45),('spine_02',(0,0,1),8)], 'stride':[('thigh_l',(1,0,0),-20),('calf_l',(1,0,0),25),('thigh_r',(1,0,0),15),('calf_r',(1,0,0),10),('upperarm_l',(1,0,0),15),('upperarm_r',(1,0,0),-15)], 'crouch':[('thigh_l',(1,0,0),-40),('thigh_r',(1,0,0),-40),('calf_l',(1,0,0),65),('calf_r',(1,0,0),65),('spine_02',(1,0,0),22)]}.items():
 reset()
 for k,a,d in angles:rotate(k,a,d)
 render('complete-'+pose,(3,-5,1.55))
