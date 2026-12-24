import bpy,sys,pathlib
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:]; src=pathlib.Path(args[0]);out=pathlib.Path(args[1]);views=args[2:] or ['front','hero','profile','back','game']
out.parent.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=str(src.resolve()),use_scripts=False)
scene=bpy.context.scene
for obj in list(scene.objects):
 if obj.type in {'CAMERA','LIGHT'}: bpy.data.objects.remove(obj,do_unlink=True)
scene.world=bpy.data.worlds.new('Neutral portrait');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.22,.23,.25,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.36
def area(name,loc,power,size,color):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.size=size;d.color=color;o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,-.04,1.70))-o.location).to_track_quat('-Z','Y').to_euler()
area('Key',(-.9,-1.2,2.35),70,1.0,(1,.97,.91));area('Fill',(1,-.85,1.75),24,1,(.84,.91,1));area('Rim',(.50,.85,2.25),55,.9,(1,.93,.85))
cd=bpy.data.cameras.new('PortraitCam');cd.type='ORTHO';c=bpy.data.objects.new('PortraitCam',cd);scene.collection.objects.link(c);scene.camera=c
scene.render.engine='CYCLES';scene.cycles.samples=40;scene.cycles.use_denoising=False;scene.render.resolution_x=480;scene.render.resolution_y=620;scene.render.resolution_percentage=100;scene.view_settings.view_transform='AgX';scene.render.image_settings.file_format='PNG';scene.render.threads_mode='FIXED';scene.render.threads=3
rig={'front':((0,-3,1.73),.46),'hero':((1.8,-3,1.76),.46),'profile':((3,0,1.72),.46),'back':((0,3,1.73),.46),'game':((1.8,-3,4.1),1.5)}
for name in views:
 loc,scale=rig[name];target=(0,-.04,1.695)
 c.location=loc;c.rotation_euler=(Vector(target)-c.location).to_track_quat('-Z','Y').to_euler();cd.ortho_scale=scale
 scene.render.filepath=str(out.parent/(out.name+'-'+name+'.png'));bpy.ops.render.render(write_still=True)
