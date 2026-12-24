import bpy,pathlib,math
from mathutils import Vector
root=pathlib.Path(__file__).resolve().parent
bpy.ops.wm.open_mainfile(filepath=str(root/'marshal-v9-aged-head-v4.blend'),use_scripts=False)
scene=bpy.context.scene
rig=next(o for o in scene.objects if o.type=='ARMATURE')
with bpy.data.libraries.load(str(root.parent/'marshal-body-v9-hair/hair-v6.blend'),link=False) as (src,dst):
 dst.objects=[n for n in src.objects if n.startswith('Character_Hair_') or n.startswith('Character_Beard_')]
for o in dst.objects:
 if o.name not in scene.objects:scene.collection.objects.link(o)
 if o.type=='MESH':
  m=o.matrix_world.copy();o.parent=rig;o.matrix_world=m
  for mod in o.modifiers:
   if mod.type=='ARMATURE':mod.object=rig
  o.hide_render=False
for o in scene.objects:
 if o.type=='LIGHT' or (o.type=='MESH' and o.name!='Body_ClothedSkin' and not o.name.startswith(('Marshal_ScanEyeFixed','Character_Hair_','Character_Beard_','Armor_Torso_Gorget_'))):o.hide_render=True
scene.world=bpy.data.worlds.new('Portrait neutral studio');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.23,.25,.30,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.33
def area(name,loc,power,size,color,target=(0,0,1.70)):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.size=size;d.color=color;o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();return o
area('Key',(-1.7,-2.5,2.6),210,2,(1,.91,.82));area('Fill',(1.8,-1.5,1.8),85,1.7,(.78,.86,1));area('Rim',(1.5,1.5,2.5),180,1.2,(1,.91,.80))
cd=bpy.data.cameras.new('PortraitCam');cd.type='ORTHO';c=bpy.data.objects.new('PortraitCam',cd);scene.collection.objects.link(c);scene.camera=c
scene.render.engine='CYCLES';scene.cycles.samples=8;scene.cycles.use_denoising=False;scene.render.resolution_x=480;scene.render.resolution_y=620;scene.render.resolution_percentage=100;scene.view_settings.view_transform='AgX';scene.render.image_settings.file_format='PNG'
for name,loc,scale,target in [('front',(0,-3,1.72),.47,(0,-.045,1.685)),('hero',(1.9,-3,1.84),.50,(0,-.045,1.675))]:
 c.location=loc;c.rotation_euler=(Vector(target)-c.location).to_track_quat('-Z','Y').to_euler();cd.ortho_scale=scale
 scene.render.filepath=str(root/(name+'-head-hair-v4.png'));bpy.ops.render.render(write_still=True)
