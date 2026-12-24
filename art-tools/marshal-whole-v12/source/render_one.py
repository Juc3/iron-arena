import bpy,sys,json,pathlib,math
from mathutils import Vector,Quaternion,Matrix
P=pathlib.Path(__file__).resolve().parent
isglb='--glb' in sys.argv
if isglb:
 bpy.ops.wm.read_factory_settings(use_empty=True)
 bpy.ops.import_scene.gltf(filepath=str(P/'marshal-complete-v12.glb'))
else:bpy.ops.wm.open_mainfile(filepath=str(P/('preliminary.blend' if '--preview' in sys.argv else 'marshal-complete-v12.blend')),load_ui=False,use_scripts=False)
scene=bpy.context.scene
rig=next(o for o in scene.objects if o.type=='ARMATURE')
scene.world=bpy.data.worlds.new('Dark slate studio');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.22,.25,.31,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.47
def area(name,loc,power,size,color):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=color;o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,0,.98))-o.location).to_track_quat('-Z','Y').to_euler()
area('Key',(-3,-4,4),620,4,(1,.91,.82));area('Fill',(3,-1,2),300,3,(.78,.87,1));area('Rim',(1,2,3),420,2,(1,.87,.75))
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.008));plane=bpy.context.object;m=bpy.data.materials.new('Studio floor');m.diffuse_color=(.045,.05,.058,1);plane.data.materials.append(m)
cd=bpy.data.cameras.new('camera');cd.type='ORTHO';cd.ortho_scale=2.2;c=bpy.data.objects.new('camera',cd);scene.collection.objects.link(c);scene.camera=c
scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.use_denoising=False;scene.render.resolution_x=600;scene.render.resolution_y=800;scene.render.resolution_percentage=100;scene.view_settings.view_transform='AgX';scene.render.image_settings.file_format='PNG'
def render(name,loc,target=(0,0,.93),scale=2.12,px=(600,800)):
 c.location=loc;c.rotation_euler=(Vector(target)-c.location).to_track_quat('-Z','Y').to_euler();cd.ortho_scale=scale;scene.render.resolution_x=px[0];scene.render.resolution_y=px[1]
 scene.render.filepath=str(P/(('final-glb-' if isglb else ('preliminary-' if '--preview' in sys.argv else 'final-'))+name+'.png'));bpy.ops.render.render(write_still=True)

# Default clothed view; inspection body intentionally hidden, retired mantle archive stays excluded.
for o in scene.objects:
 if o.name=='Body_Inspection':o.hide_render=True;o.hide_set(True)

args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else ['hero']
view=args[0];scenes={'front':((0,-5,.93),(0,0,.93),2.12,(600,800)), 'hero':((3,-5,1.55),(0,0,.93),2.12,(600,800)), 'profile':((5,0,1.15),(0,0,.93),2.12,(600,800)), 'back':((0,5,.93),(0,0,.93),2.12,(600,800)), 'portrait':((1.5,-5,1.9),(0,0,1.65),.51,(650,800))}
loc,target,scale,px=scenes[view]
scene.cycles.samples=24 if view in ('hero','front') else 16 if view!='portrait' else 24
render('portrait' if view=='portrait' else 'complete-'+view,loc,target,scale,px)
