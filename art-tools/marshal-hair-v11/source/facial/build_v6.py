import bpy,math,pathlib,random,json,sys,numpy as np
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
P=pathlib.Path(__file__).resolve().parent
bpy.ops.wm.open_mainfile(filepath=str(P.parent/'marshal-body-v10-release/head-b3-v8-combined.blend'),use_scripts=False)
rig=bpy.data.objects['MarshalStudio53Rig']; head=bpy.data.objects['V10_HeadB_ElderDonor']; scene=bpy.context.scene
for o in list(scene.objects):
 if o.name.startswith(('Character_Beard_V10_','Character_Hair_V10_Brow')):bpy.data.objects.remove(o,do_unlink=True)
verts=[head.matrix_world@v.co for v in head.data.vertices]; polys=[tuple(p.vertices) for p in head.data.polygons]
bvh=BVHTree.FromPolygons(verts,polys); kd=KDTree(len(verts))
for i,p in enumerate(verts):kd.insert(p,i)
kd.balance()
r=random.Random(32)
def sm(t):t=max(0,min(1,t));return t*t*(3-2*t)
def face(x,z):
 p,n,i,d=bvh.ray_cast(Vector((x,-.6,z)),Vector((0,1,0)),.9)
 if p is None or p.y>-.07:return None
 return p,n.normalized()
def surface(p,m=.00065):
 q,n,i,d=bvh.find_nearest(p)
 if (p-q).dot(n)<m:return q+n*m
 return p
# Original textured cutout atlas. A threshold node permits deterministic MASK export.
mat=bpy.data.materials.new('V11 facial tuft atlas | directional silver');mat.use_nodes=True;mat.use_backface_culling=False
nodes=mat.node_tree.nodes;links=mat.node_tree.links;bs=nodes.get('Principled BSDF');bs.inputs['Metallic'].default_value=0;bs.inputs['Roughness'].default_value=.78;bs.inputs['Specular IOR Level'].default_value=.14;bs.inputs['Anisotropic'].default_value=.38 if 'Anisotropic' in bs.inputs else 0
im=nodes.new('ShaderNodeTexImage');im.image=bpy.data.images.load(str(P/'beard-atlas-v6.png'));im.image.pack();links.new(im.outputs['Color'],bs.inputs['Base Color'])
mask=nodes.new('ShaderNodeMath');mask.operation='GREATER_THAN';mask.inputs[1].default_value=.30;links.new(im.outputs['Alpha'],mask.inputs[0]);links.new(mask.outputs[0],bs.inputs['Alpha'])
ntex=nodes.new('ShaderNodeTexImage');ntex.image=bpy.data.images.load(str(P/'beard-normal-v6.png'));ntex.image.colorspace_settings.name='Non-Color';ntex.image.pack();nm=nodes.new('ShaderNodeNormalMap');nm.inputs['Strength'].default_value=.20;links.new(ntex.outputs['Color'],nm.inputs['Color']);links.new(nm.outputs['Normal'],bs.inputs['Normal'])
class Tufts:
 def __init__(self,name):self.name=name;self.v=[];self.f=[];self.uv=[];self.weights=[];self.paths=[]
 def add(self,path,width,seed):
  # Shape a cambered, narrow lock around the guide, not a single flat plane.
  i0=len(self.v);N=len(path);tile=r.randrange(16);rx=tile%4;ry=tile//4
  q,i,d=kd.find(path[0]); vw=head.data.vertices[i].groups; weights={head.vertex_groups[g.group].name:g.weight for g in vw if g.weight>1e-7};wtotal=sum(weights.values());weights={k:v/wtotal for k,v in weights.items()}
  self.paths.append([tuple(v) for v in path])
  for i,p in enumerate(path):
   t=i/(N-1);f=(path[min(N-1,i+1)]-path[max(0,i-1)]).normalized();q,n,idx,d=bvh.find_nearest(p);n=(n-f*n.dot(f)).normalized();across=f.cross(n).normalized()
   # Slight fan, curved in cross-section, varying tip width. UV texture controls true fiber taper.
   w=width*(.65+.35*math.sin(math.pi*t*.9))*(1-.50*t**3)
   for j in range(3):
    u=j*.5;pc=p+across*(u-.5)*w+n*((1-abs(u-.5)*2)*w*.14)
    pc=surface(pc,.00035 if i==0 else .00060)
    self.v.append(pc);self.uv.append(((rx+u)/4,1-(ry+t)/4))
    nearest=kd.find_n(pc,4); ww={}; total=0
    for co,vi,dist in nearest:
     qw=1/max(.0002,dist)**2;total+=qw
     for g in head.data.vertices[vi].groups:
      name=head.vertex_groups[g.group].name;ww[name]=ww.get(name,0)+qw*g.weight
    norm=sum(ww.values());self.weights.append({k:v/norm for k,v in ww.items()})
   if i>0:
    a=i0+(i-1)*3;b=i0+i*3
    for j in range(2):self.f.append((a+j,a+j+1,b+j+1,b+j))
 def finish(self):
  me=bpy.data.meshes.new(self.name+' editable cards');me.from_pydata(self.v,[],self.f);me.update();ob=bpy.data.objects.new(self.name,me);scene.collection.objects.link(ob);me.materials.append(mat)
  uv=me.uv_layers.new(name='UVMap')
  for l in me.loops:uv.data[l.index].uv=self.uv[l.vertex_index]
  for f in me.polygons:f.use_smooth=True
  ob.parent=rig;ob.matrix_parent_inverse=Matrix.Identity(4);ob.matrix_basis=Matrix.Identity(4)
  for name in sorted(set(k for w in self.weights for k in w)):
   g=ob.vertex_groups.new(name=name)
   for i,w in enumerate(self.weights):
    if name in w:g.add([i],w[name],'REPLACE')
  mod=ob.modifiers.new('Canonical skin attachment','ARMATURE');mod.object=rig;ob['tuft_count']=len(self.paths);return ob

def mkpath(x,z,dx,dz,lift,kind):
 root=face(x,z)
 if root is None:return None
 p0,n0=root;N=7;path=[];phi=r.uniform(-2,2)
 for i in range(N):
  t=i/(N-1);xx=x+dx*t+.0007*math.sin(phi+t*5)*math.sin(math.pi*t);zz=z+dz*t
  if kind=='beard' and zz<1.612:
   # Free chin-edge tips: follow chin tangent outward rather than returning to neck.
   q=face(xx,1.612)
   if q is None:q=(p0,n0)
   p,n=q;p.z=zz;p.y-=max(0,1.612-zz)*.34
  else:
   q=face(xx,zz)
   if q is None:return None
   p,n=q
  hh=.00045+lift*math.sin(math.pi*t*.72)**.8
  path.append(surface(p+n*hh))
 return path
beard=Tufts('Character_Beard_V11_ArticulatedTufts');must=Tufts('Character_Beard_V11_MoustacheTufts');brow=Tufts('Character_Hair_V11_BrowTufts')
# Slightly broad rounded chin. Short sparse roots gradient and distinct groups with lengths, curvature and density.
for i in range(355):
 x=r.uniform(-.037,.037);a=abs(x)/.037
 if r.random()<.40*a*a:continue
 z=r.uniform(1.616+.006*a,1.641-.008*a)
 frac=(z-(1.616+.006*a))/(.025-.014*a)
 if frac>.68 and r.random()<.68:continue
 dz=-r.uniform(.010,.027)*(1-.54*a)
 # Some separate silhouette wisps extend 2–8mm below chin, but no long pointed chin tassel.
 end=max(1.599+r.uniform(0,.005)+.013*a**1.6,z+dz);dz=end-z
 dx=-x*r.uniform(.07,.20)+r.uniform(-.002,.002)
 width=r.uniform(.0019,.0035)*(1-.22*frac);path=mkpath(x,z,dx,dz,r.uniform(.001,.0042),'beard')
 if path:beard.add(path,width,i)
# moustache: feathered sides; avoid philtrum and lip. Alternate shifted roots and diagonally down-out paths.
for side in (-1,1):
 for i in range(83):
  x=side*r.uniform(.003,.033);a=abs(x)/.033;z=1.663+.0014*math.sin(a*math.pi)-.004*a+r.uniform(-.0022,.0023)
  dz=-r.uniform(.0035,.008)*(0.7+.55*a);dx=side*r.uniform(.0020,.0055)
  path=mkpath(x,z,dx,dz,r.uniform(.0005,.0016),'must')
  if path:must.add(path,r.uniform(.0015,.0025),i)
 for i in range(56):
  x=side*r.uniform(.012,.057);a=abs(x)/.057;z=1.737+.0037*math.exp(-((abs(x)-.032)/.021)**2)+r.uniform(-.0014,.0018)
  dx=side*r.uniform(.004,.008);dz=r.uniform(-.0011,.0015)+(.001 if a<.5 else -.0005)
  path=mkpath(x,z,dx,dz,r.uniform(.00035,.00075),'brow')
  if path:brow.add(path,r.uniform(.0014,.0024),i)
objs=[beard.finish(),must.finish(),brow.finish()];report={}
for o in objs:
 o.data.calc_loop_triangles();o.data.calc_tangents();report[o.name]={'tufts':o['tuft_count'],'triangles':len(o.data.loop_triangles),'vertices':len(o.data.vertices),'weights':sorted(o.vertex_groups.keys())}
(P/'facial-tufts-report.json').write_text(json.dumps(report,indent=2));print(report,flush=True)
bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(P/'facial-tufts-v6.blend'),compress=True)
bpy.ops.object.select_all(action='DESELECT');rig.select_set(True)
for o in objs:o.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=str(P/'facial-tufts-v6.glb'),export_format='GLB',use_selection=True,export_yup=True,export_animations=False,export_tangents=True)
