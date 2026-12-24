import bpy,math;from mathutils import Vector;from pathlib import Path;P=Path("marshal-body-v7-regalia")
# preview stage
scene=bpy.context.scene
def light(name,loc,power,size,color):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=color;o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,0,.98))-o.location).to_track_quat('-Z','Y').to_euler()
light('Key',(-2,-5,4),520,3.1,(1,.85,.72));light('Fill',(3,-2,2.8),280,3,(.69,.81,1));light('Rim',(2,4,3),620,2.7,(1,.76,.55));light('Rear Fill',(-2,4,2.6),330,2.7,(.76,.83,1))
scene.world=bpy.data.worlds.new("Preview World");scene.world.color=(.12,.12,.12)
cd=bpy.data.cameras.new('camera');cd.type='ORTHO';cd.ortho_scale=2.1;c=bpy.data.objects.new('camera',cd);scene.collection.objects.link(c);scene.camera=c
scene.render.engine='CYCLES';scene.cycles.samples=12;scene.cycles.use_denoising=False;scene.render.resolution_x=520;scene.render.resolution_y=720;scene.render.resolution_percentage=100;scene.view_settings.view_transform='AgX';scene.render.image_settings.file_format='PNG'
def render(name,loc,target=(0,0,.93),scale=2.15,px=(520,720)):
 c.location=loc;c.rotation_euler=(Vector(target)-c.location).to_track_quat('-Z','Y').to_euler();cd.ortho_scale=scale;scene.render.resolution_x=px[0];scene.render.resolution_y=px[1];scene.render.filepath=str(P/(name+'.png'));bpy.ops.render.render(write_still=True)
render('front',(2.8,-5,1.45));render('back',(2.6,5,1.50));render('boots',(2.4,-4,.67),(.03,0,.20),.54,(620,560))
