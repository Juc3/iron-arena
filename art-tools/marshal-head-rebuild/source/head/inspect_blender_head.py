import bpy,pathlib,numpy as np,math,json
from mathutils import Vector,Matrix
root=pathlib.Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
source=root.parent/'character-pipeline-research/official-human-base.blend'
with bpy.data.libraries.load(str(source),link=False) as (src,dst):
 dst.objects=[n for n in src.objects if n.startswith('GEO-head_sculpting_realistic')]
objs=dst.objects
for o in objs:bpy.context.scene.collection.objects.link(o)
bpy.context.view_layer.update()
body=next(o for o in objs if o.name=='GEO-head_sculpting_realistic');print('BODY',body.name,len(body.data.vertices),[(m.name,m.type,getattr(m,'levels',None),getattr(m,'total_levels',None))for m in body.modifiers],body.matrix_world,flush=True)
for mod in body.modifiers:
 if mod.type=='MULTIRES':mod.levels=min(2,mod.total_levels);mod.render_levels=mod.levels
# Bake actual world geometry (source matrix) and normalize anatomical height to .31m, same as head benchmark.
bpy.context.view_layer.update()
deps=bpy.context.evaluated_depsgraph_get();b=body.evaluated_get(deps);v=np.array([body.matrix_world@p.co for p in b.data.vertices]);mi=v.min(0);ma=v.max(0);center=(mi+ma)/2;s=.31/(ma[2]-mi[2])
print('bounds',mi,ma,'eval verts',len(v),flush=True)
for o in objs:
 print('obj',o.name, o.matrix_world, len(o.data.vertices),flush=True)
 o.matrix_world=Matrix.Scale(s,4)@Matrix.Translation(-Vector(center))@o.matrix_world
scene=bpy.context.scene;scene.world=bpy.data.worlds.new('Portrait');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.23,.24,.27,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.40
m=bpy.data.materials.new('Neutral anatomy clay');m.use_nodes=True;p=m.node_tree.nodes['Principled BSDF'];p.inputs['Base Color'].default_value=(.35,.29,.23,1);p.inputs['Roughness'].default_value=.72
body.data.materials.clear();body.data.materials.append(m)
def area(loc,power,size):
 d=bpy.data.lights.new('a','AREA');d.energy=power;d.size=size;o=bpy.data.objects.new('a',d);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
area((-.65,-.85,.8),48,.95);area((.70,-.5,.30),25,.75);area((.35,.65,.60),45,.65)
cd=bpy.data.cameras.new('cam');cd.type='ORTHO';cd.ortho_scale=.39;cam=bpy.data.objects.new('cam',cd);scene.collection.objects.link(cam);scene.camera=cam
scene.render.engine='CYCLES';scene.cycles.samples=8;scene.cycles.use_denoising=False;scene.render.resolution_x=480;scene.render.resolution_y=560;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.view_settings.view_transform='AgX'
for name,loc in [('front',(0,-2,.05)),('hero',(1.3,-2,.10)),('side',(2,0,.02))]:
 cam.location=Vector(loc);cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler();scene.render.filepath=str(root/('studio-head-'+name+'.png'));bpy.ops.render.render(write_still=True)
