"""Private research head/upper-shoulder crops only. Not character art."""
import bpy,pathlib,math
from mathutils import Vector
root=pathlib.Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
# MakeHuman full skin mesh; extract only head region for non-explicit visual study.
bpy.ops.import_scene.gltf(filepath=str(root/'mpfb-body-rig-probe.glb'))
m=next(o for o in bpy.context.scene.objects if o.type=='MESH')
v0=[m.matrix_world@v.co for v in m.data.vertices]
f0=[tuple(p.vertices) for p in m.data.polygons]
v1=[];f1=[]
for l in (root/'official-studio-realistic-male-l2.obj').read_text().splitlines():
 if l.startswith('v '):v1.append(Vector(tuple(map(float,l.split()[1:4]))))
 elif l.startswith('f '):f1.append(tuple(int(i)-1 for i in l.split()[1:]))
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
def crop_to_bust(v,f,name):
 z0=min(q.z for q in v);z1=max(q.z for q in v);scale=1.68/(z1-z0)
 vv=[Vector((q.x*scale,q.y*scale,(q.z-z0)*scale)) for q in v]
 fs=[p for p in f if all(vv[i].z>1.37 for i in p)];ids=sorted({i for p in fs for i in p});idx={i:k for k,i in enumerate(ids)}
 mesh=bpy.data.meshes.new(name);mesh.from_pydata([vv[i] for i in ids],[],[[idx[k] for k in p] for p in fs]);mesh.update()
 obj=bpy.data.objects.new(name,mesh);scene.collection.objects.link(obj)
 for p in mesh.polygons:p.use_smooth=True
 return obj
ob0=crop_to_bust(v0,f0,'MPFB base');ob1=crop_to_bust(v1,f1,'Studio level2')
# GPU-free CPU Cycles render with neutral studio light.
mat=bpy.data.materials.new('neutral clay');mat.diffuse_color=(.38,.38,.38,1);mat.use_nodes=True;bs=mat.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(.38,.38,.38,1);bs.inputs['Roughness'].default_value=.77
for o in [ob0,ob1]:o.data.materials.append(mat)
world=bpy.data.worlds.new('world');scene.world=world;world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.3,.3,.3,1);world.node_tree.nodes['Background'].inputs[1].default_value=.4
def area(name,pos,power,sz):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=sz;o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector((0,0,1.55))-o.location).to_track_quat('-Z','Y').to_euler()
area('key',(-.8,-1.3,2.35),65,1.25);area('fill',(.8,-.8,1.7),30,.8);area('rim',(0,.9,2.0),45,.8)
cd=bpy.data.cameras.new('camera');cd.type='ORTHO';cd.ortho_scale=.38;c=bpy.data.objects.new('camera',cd);scene.collection.objects.link(c);scene.camera=c
scene.render.engine='CYCLES';scene.cycles.samples=12;scene.cycles.use_denoising=False;scene.render.resolution_x=400;scene.render.resolution_y=400;scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX';scene.render.image_settings.file_format='PNG'
for n,o in [('mpfb',ob0),('studio',ob1)]:
 for other in [ob0,ob1]:other.hide_render=other!=o
 for angle,xyz in [('front',(0,-2,1.53)),('threequarter',(1.2,-2,1.64)),('side',(2,0,1.53))]:
  c.location=xyz;c.rotation_euler=(Vector((0,-.01,1.53))-c.location).to_track_quat('-Z','Y').to_euler()
  scene.render.filepath=str(root/f'base-{n}-{angle}.png');bpy.ops.render.render(write_still=True)
