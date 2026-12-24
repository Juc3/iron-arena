import bpy,sys,pathlib
from mathutils import Vector
P=pathlib.Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(P/'preview-headtone.glb'))
scene=bpy.context.scene
for o in scene.objects:
 if o.type=='MESH':
  o.hide_render=not o.name.startswith(('Body_ClothedSkin','Marshal_ScanEyeFixed','Character_Hair_','Character_Beard_','Armor_Torso_Gorget','Armor_Shoulders_Cap','Character_Cloak_ShoulderFold','Character_Cloak_Clasp'))
scene.world=bpy.data.worlds.new('Dark slate studio');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.22,.25,.31,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.47
def area(name,loc,power,size,color):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=color;o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,0,.98))-o.location).to_track_quat('-Z','Y').to_euler()
area('Key',(-3,-4,4),620,4,(1,.91,.82));area('Fill',(3,-1,2),300,3,(.78,.87,1));area('Rim',(1,2,3),420,2,(1,.87,.75))
cd=bpy.data.cameras.new('camera');cd.type='ORTHO';cd.ortho_scale=.49;c=bpy.data.objects.new('camera',cd);scene.collection.objects.link(c);scene.camera=c;c.location=(0,-5,1.65);c.rotation_euler=(Vector((0,0,1.65))-c.location).to_track_quat('-Z','Y').to_euler()
scene.render.engine='CYCLES';scene.cycles.samples=10;scene.cycles.use_denoising=False;scene.render.resolution_x=480;scene.render.resolution_y=600;scene.render.resolution_percentage=100;scene.view_settings.view_transform='AgX';scene.render.image_settings.file_format='PNG';scene.render.filepath=str(P/'preview-headtone.png');bpy.ops.render.render(write_still=True)
