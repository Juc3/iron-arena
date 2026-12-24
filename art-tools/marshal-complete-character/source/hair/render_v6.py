import bpy, pathlib, math
from mathutils import Vector, Matrix, Quaternion
root=pathlib.Path(__file__).resolve().parent
bpy.ops.wm.open_mainfile(filepath=str(root/'hair-v6.blend'),load_ui=False,use_scripts=False)
scene=bpy.context.scene;rig=next(o for o in scene.objects if o.type=='ARMATURE')
for o in scene.objects:
 if o.type!='MESH':continue
 show=o.name.startswith(('Character_Hair_','Character_Beard_','Marshal_ScanEyeFixed','Armor_Torso_Gorget','Armor_Shoulders_Cap','Garment_Tunic')) or o.name=='Body_ClothedSkin'
 o.hide_render=not show;o.hide_set(not show)
# actual Blender studio inspection from every angle of the face and hair layers.
scene.world=bpy.data.worlds.new('Head portrait studio');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.17,.20,.25,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.46
def area(name,loc,power,size,color):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=color;o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,-.04,1.70))-o.location).to_track_quat('-Z','Y').to_euler()
area('Head Key',(-1.7,-2.5,2.8),340,2.4,(1,.91,.83));area('Head Fill',(1.4,-1.3,2.04),120,1.8,(.78,.87,1));area('Head Rim',(1.0,1.7,2.4),250,1.6,(1,.87,.76))
cd=bpy.data.cameras.new('Head camera');cd.type='ORTHO';c=bpy.data.objects.new('Head camera',cd);scene.collection.objects.link(c);scene.camera=c
scene.render.engine='CYCLES';scene.cycles.samples=8;scene.cycles.use_denoising=False;scene.render.resolution_x=640;scene.render.resolution_y=700;scene.render.resolution_percentage=100;scene.view_settings.view_transform='AgX';scene.render.image_settings.file_format='PNG';scene.cycles.transparent_max_bounces=16
def render(name,loc,target=(0,-.04,1.72),scale=.50,px=(420,480)):
 c.location=loc;c.rotation_euler=(Vector(target)-c.location).to_track_quat('-Z','Y').to_euler();cd.ortho_scale=scale;scene.render.resolution_x=px[0];scene.render.resolution_y=px[1];scene.render.filepath=str(root/('v6-'+name+'.png'));bpy.ops.render.render(write_still=True)
render('back',(0,3,1.72));render('hero',(2,-3,1.86));render('side',(3,0,1.72));render('front',(0,-3,1.72))
def rotate(name,axis,deg):
 b=rig.pose.bones[name];loc=b.bone.matrix_local.to_quaternion().inverted()@Vector(axis);b.rotation_mode='QUATERNION';b.rotation_quaternion=Quaternion(loc,math.radians(deg))
rotate('head',(0,0,1),28);rotate('neck_01',(1,0,0),-10);bpy.context.view_layer.update();render('pose-turn',(2,-3,1.86))
