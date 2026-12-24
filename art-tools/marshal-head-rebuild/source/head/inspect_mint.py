import bpy,pathlib,numpy as np,math,json
from mathutils import Vector
root=pathlib.Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(root/'mint-old-man-original.glb'))
o=max([o for o in bpy.context.scene.objects if o.type=='MESH'],key=lambda o:len(o.data.vertices))
v=np.array([o.matrix_world@p.co for p in o.data.vertices]);mi=v.min(0);ma=v.max(0);center=(mi+ma)/2
print('MINT original bounds',mi,ma,'verts',len(v),'faces',len(o.data.polygons),'materials',[m.name for m in o.data.materials],flush=True)
# Normalize scale to portrait dimensions for honest review only, no pretending hand/eye skin compatibility.
o.location-=Vector(center);s=.31/(ma[2]-mi[2]);o.scale*=s;bpy.context.view_layer.update()
# actual normalized bounds
vv=np.array([o.matrix_world@p.co for p in o.data.vertices]);c=(vv.min(0)+vv.max(0))/2
scene=bpy.context.scene;scene.world=bpy.data.worlds.new('Portrait world');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.25,.25,.25,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.40
def area(name,loc,power,size):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.size=size;o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(c)-o.location).to_track_quat('-Z','Y').to_euler()
area('key',(-.65,-.85,.8),48,.95);area('fill',(.70,-.5,.30),25,.75);area('rim',(.35,.65,.60),45,.65)
cd=bpy.data.cameras.new('cam');cd.type='ORTHO';cd.ortho_scale=.39;cam=bpy.data.objects.new('cam',cd);scene.collection.objects.link(cam);scene.camera=cam
scene.render.engine='CYCLES';scene.cycles.samples=8;scene.cycles.use_denoising=False;scene.render.resolution_x=480;scene.render.resolution_y=560;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.view_settings.view_transform='AgX'
for name,loc in [('front',(0,-2,.05)),('hero',(1.3,-2,.10)),('side',(2,0,.02)),('back',(0,2,.02))]:
 cam.location=Vector(c)+Vector(loc);cam.rotation_euler=(Vector(c)-cam.location).to_track_quat('-Z','Y').to_euler();scene.render.filepath=str(root/('mint-'+name+'.png'));bpy.ops.render.render(write_still=True)
