import bpy,pathlib,gzip,json,math
from mathutils import Vector
root=pathlib.Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(root/'mpfb-old-male-rig-probe.glb'))
m=next(o for o in bpy.context.scene.objects if o.type=='MESH')
zmax=max((m.matrix_world@v.co).z for v in m.data.vertices)
scene=bpy.context.scene
mat=bpy.data.materials.new('research CC0 old skin');mat.use_nodes=True;n=mat.node_tree.nodes;bs=n['Principled BSDF']
tex=n.new('ShaderNodeTexImage');tex.image=bpy.data.images.load(str(root/'old_eurasian_male_diffuse.png'),check_existing=True);tex.image.colorspace_settings.name='sRGB';mat.node_tree.links.new(tex.outputs['Color'],bs.inputs['Base Color']);bs.inputs['Roughness'].default_value=.62
m.data.materials.clear();m.data.materials.append(mat)
# CC0 MHCLO barycentric fit uses full original source, including eye helper vertices.
raw=[];bodyids=set();group=''
for line in (root/'base.obj').read_text().splitlines():
 if line.startswith('v '):raw.append(Vector(tuple(map(float,line.split()[1:4]))))
 elif line.startswith('g '):group=line.split()[1]
 elif line.startswith('f ') and group=='body':bodyids.update(int(i.split('/')[0])-1 for i in line.split()[1:])
with gzip.open(root/'caucasian-male-old.target.gz','rt') as f:
 for l in f:
  i,x,y,z=l.split();raw[int(i)]+=Vector((float(x),float(y),float(z)))
floor=min(raw[i].y for i in bodyids)
def conv(v):return Vector((v.x,-v.z,v.y-floor))*.1
scales=[1.,1.,1.];maps=[];state=False
for l in (root/'public-eye-high-poly.mhclo').read_text().splitlines():
 t=l.split()
 if not t or t[0].startswith('#'):continue
 if t[0] in ('x_scale','y_scale','z_scale'):
  axis='xyz'.index(t[0][0]);a,b=int(t[1]),int(t[2]);scales[axis]=abs(raw[a][axis]-raw[b][axis])/float(t[3])
 elif t[0]=='verts':state=True
 elif state:
  if len(t)==1:maps.append(raw[int(t[0])].copy())
  elif len(t)==9:
   ids=list(map(int,t[:3]));weights=list(map(float,t[3:6]));offset=Vector([float(x)*scale for x,scale in zip(t[6:],scales)]);maps.append(sum((raw[i]*w for i,w in zip(ids,weights)),Vector())+offset)
  else:break
uvs=[];polys=[];vertexcount=0
for line in (root/'public-eye-high-poly.obj').read_text().splitlines():
 if line.startswith('v '):vertexcount+=1
 elif line.startswith('vt '):uvs.append(tuple(map(float,line.split()[1:3])))
 elif line.startswith('f '):polys.append([tuple(int(x)-1 for x in i.split('/')[:2]) for i in line.split()[1:]])
assert vertexcount==len(maps),(vertexcount,len(maps))
me=bpy.data.meshes.new('CC0 eye pair');me.from_pydata([conv(x) for x in maps],[],[[x[0] for x in poly] for poly in polys]);me.update()
uv=me.uv_layers.new(name='EyeUV')
for p,poly in zip(me.polygons,polys):
 p.use_smooth=True
 for li,x in zip(p.loop_indices,poly):uv.data[li].uv=uvs[x[1]]
eyes=bpy.data.objects.new('Separate fitted eye pair',me);scene.collection.objects.link(eyes)
em=bpy.data.materials.new('CC0 eye material');em.use_nodes=True;es=em.node_tree.nodes['Principled BSDF'];et=em.node_tree.nodes.new('ShaderNodeTexImage');et.image=bpy.data.images.load(str(root/'public-eye-brownlight_eye.png'),check_existing=True);em.node_tree.links.new(et.outputs['Color'],es.inputs['Base Color']);em.node_tree.links.new(et.outputs['Alpha'],es.inputs['Alpha']);es.inputs['Roughness'].default_value=.20;me.materials.append(em)
(root/'eye-fit-probe.json').write_text(json.dumps({'eye_vertices':vertexcount,'mapped_vertices':len(maps),'eyes_separate':True,'axis_scale':scales,'source':'MakeHuman CC0 core high-poly eyes with MHCLO fit and brownlight texture; diagnostic material only'},indent=2))

world=bpy.data.worlds.new('world');scene.world=world;world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.25,.25,.25,1);world.node_tree.nodes['Background'].inputs[1].default_value=.35
aim=Vector((0,-.015,zmax-.12))
def area(name,pos,power,size):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=pos;o.rotation_euler=(aim-o.location).to_track_quat('-Z','Y').to_euler()
area('key',(-.8,-1.3,2.35),65,1.25);area('fill',(.8,-.8,1.7),30,.8);area('rim',(0,.9,2.0),45,.8)
cd=bpy.data.cameras.new('camera');cd.type='ORTHO';cd.ortho_scale=.32;c=bpy.data.objects.new('camera',cd);scene.collection.objects.link(c);scene.camera=c
scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.use_denoising=False;scene.render.resolution_x=420;scene.render.resolution_y=420;scene.render.resolution_percentage=100;scene.view_settings.view_transform='AgX';scene.render.image_settings.file_format='PNG'
for name,xyz in [('front',(0,-2,zmax-.12)),('threequarter',(1.2,-2,zmax-.09))]:
 c.location=xyz;c.rotation_euler=(aim-c.location).to_track_quat('-Z','Y').to_euler()
 scene.render.filepath=str(root/f'old-skin-eyes-{name}.png');bpy.ops.render.render(write_still=True)
