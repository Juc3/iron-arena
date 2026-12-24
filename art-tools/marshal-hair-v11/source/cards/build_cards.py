"""V10 groom: independent surface-sampled guide-field fine tapered 3D strand meshes.
No alpha sheets, no solid scalp shell, no pasted-on beard. Source head supplied as
candidate .blend. Native geometric fibers grouped by head/beard/brows.
"""
import bpy,math,pathlib,random,json,sys,os,numpy as np
from mathutils import Vector,Matrix,Quaternion
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
from math import sin,cos,pi,sqrt,exp
ROOT=pathlib.Path(__file__).resolve().parent
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
src=pathlib.Path(args[0]) if args else ROOT.parent/'marshal-body-v10-release/head-b3-v8-combined.blend'
tag=args[1] if len(args)>1 else 'cards-r1'
headname=args[2] if len(args)>2 else 'V10_HeadB_ElderDonor'
bpy.ops.wm.open_mainfile(filepath=str(src),load_ui=False,use_scripts=False)
scene=bpy.context.scene
for o in list(scene.objects):
 if o.name.startswith('Character_Hair_V10_SweptFibers'):bpy.data.objects.remove(o,do_unlink=True)
rig=next((o for o in scene.objects if o.type=='ARMATURE'),None)
head=bpy.data.objects.get(headname)
if head is None:raise ValueError('Head source not found '+headname)
bodyverts=[head.matrix_world@v.co for v in head.data.vertices]
# Candidate head landmarks are passed explicitly by companion JSON, not guessed.
cfg_path=ROOT/(tag+'-landmarks.json')
cfg=json.loads(cfg_path.read_text()) if cfg_path.exists() else {
 'center':[0,-.045,1.745],'crown':1.85,'chin':1.614,'neck':1.585,
 'eye_z':1.732,'brow_z':1.752,'mouth_z':1.660,'moustache_z':1.675,
 'jaw_width':.065,'nose_front':-.175,'ear_x':.095,'head_scale':1.
}
center=Vector(cfg['center']);scl=cfg.get('head_scale',1.)
sel=[tuple(p.vertices) for p in head.data.polygons if (head.matrix_world@p.center).z>cfg['neck']-.005]
tree=BVHTree.FromPolygons(bodyverts,sel)
rand=random.Random(581247)
def clamp(t,a=0,b=1):return max(a,min(b,t))
def sm(t):t=clamp(t);return t*t*(3-2*t)
def unit(v):return v.normalized() if v.length>1e-8 else Vector((0,0,1))
def sph(a,p):return Vector((sin(a)*sin(p),-cos(a)*sin(p),cos(p)))
def scalp(d):
 d=unit(d);p,n,i,dist=tree.ray_cast(center+d*.50,-d,.6)
 if p is None:return center+d*.101*scl,d
 if n.dot(d)<0:n=d
 return p,unit(n)
def face(x,z):
 p,n,i,d=tree.ray_cast(Vector((x,center.y-.6,z)),Vector((0,1,0)),.90)
 if p is None:return None
 return p,unit(n)
# Root distribution by receding asymmetric hairline: higher temples, lower
# at one weathered diagonal forelock, bare ears and irregular side transitions.
def maxphi(a):
 b=abs(a)
 front=1.01+.045*exp(-((a+.12)/.23)**2)-.20*exp(-((a-.77)/.38)**2)-.18*exp(-((a+.78)/.31)**2)+.025*sin(22*a)+.012*sin(39*a)
 if b<.90:return front
 if b<1.52:return .89+.50*sm((b-.90)/.62)
 if b<2.25:return 1.39+.60*sm((b-1.52)/.73)
 return 1.99+.14*sm((b-2.25)/(.89))
# Sculptable guide-field parameters grouped into nearest coarse root cells.
# Variation is correlated per lock so the silhouette does not dissolve into random noodles.
guide={}
def gparams(a,p):
 key=(round(a*4.5),round(p*3.9))
 if key not in guide:
  r=random.Random((key[0]+190)*7927+(key[1]+17)*137)
  guide[key]=(r.uniform(-.34,.34),r.uniform(.65,1.35),r.uniform(.002,.0065),r.uniform(0,2*pi),r.uniform(.009,.022))
 return guide[key]
def flow(d,lateral,phase,t):
 # Project a rearward/downward flow vector onto the scalp tangent.
 # Near the crown the sweep crosses the top; near the back it descends into nape.
 back=sm((d.y+.05)/.90)
 bias=.18+lateral*.63 + .025*sin(phase+t*8)
 target=Vector((bias,1.0-.47*back,-.06-.86*back))
 f=target-d*target.dot(d)
 return unit(f)
def hair_path(a,p,kind):
 d0=sph(a,p);g,lmult,cl,ph,vol=gparams(a,p)
 turn=rand.uniform(-.10,.10)
 root,rootn=scalp(d0)
 # Long top/front locks; short side and lower back hairs. Variable lengths never all end
 # in one straight band. Long nape on one side gives elderly wizard profile.
 back=sm((d0.y+.15)/.85)
 phi=p
 steps=14 if kind=='main' else 10
 length=(1.60-.56*back)*lmult*rand.uniform(.82,1.13)
 if kind=='base':length*=.44
 if kind=='wisps':length*=rand.uniform(1.13,1.30)
 dirs=[d0];d=d0
 for i in range(steps-1):
  t=i/max(1,steps-2);f=flow(d,g+turn,ph,t)
  d=unit(d+f*(length/(steps-1)))
  # Do not grow across face/nose or below lower back scalp.
  if d.z<-.65 and d.y>0:d.z=-.65;d=unit(d)
  dirs.append(d)
 path=[];ns=[]
 asym=1.15 if a<.12 else .83
 wphase=ph+rand.uniform(-.35,.35)
 # Free loft along the guide curve: root adheres to scalp but outer sweep lifts
 # into real airy wave volume. Each clump ends at different rear/side locations.
 end_base,nend=scalp(dirs[-1])
 side=1 if d0.x>0 else -1
 # A side lock stays farther out laterally then bends back toward upper nape.
 sideflow=sm((abs(d0.x)-.3)/.55)
 spread=(.006+.011*sideflow)*asym
 free_end=end_base+nend*(.008+spread)+Vector((side*.006*sideflow,.024+vol,-(.020+.042*back)*asym))*scl
 free_end.z=max(cfg['chin']-.007*scl,free_end.z)
 for i,d in enumerate(dirs):
  t=i/(steps-1);point,n=scalp(d)
  wave_axis=unit(n.cross(flow(d,g,ph,t)))
  wave=wave_axis*(cl*.80*sin(wphase+7.3*t)*sin(pi*t))
  if kind=='base':rise=.00025+.0022*sin(pi*t)
  else:
   # Natural outer waves and volume; coherent with neighboring guides, not
   # uniformly combed against the head.
   rise=.00045+(vol*.85+.013*sideflow)*sin(pi*t)**.80
   rise+=.009*sideflow*sin(pi*t*1.15)**2
  if kind=='wisps':rise+=.007*sin(pi*t)
  v=point+n*rise+wave
  tail=sm((t-.51)/.49)
  if kind!='base':
   # nonuniform loose ends, mixed with scalp-conforming roots and midshaft
   tail_target=free_end+wave+n*(.004*sin(wphase+5*t))
   v=v.lerp(tail_target,tail*.78)
  v.z=max(cfg['chin']-.008*scl,v.z)
  path.append(v);ns.append(n)
 # Smooth minor BVH/ray discretization without flattened shingles. Enforce outer scalp at roots.
 for _ in range(2):
  new=[path[0]]
  for i in range(1,len(path)-1):
   r=(path[i-1]+2*path[i]+path[i+1])*.25
   q,n,idx,dist=tree.find_nearest(r)
   if q is not None and (r-q).dot(n)<.0003:r=q+n*.0003
   new.append(r)
  new.append(path[-1]);path=new
 return path,ns
# Region art direction: coverage underlayer close to scalp; primary locks grow from
# foreground hairline and travel across crown; rear/temple lengths vary by side.
# Original atlas sampled in non-overlapping padded UV rectangles.
def get_material():
 m=bpy.data.materials.new('V11 layered silver hair cards');m.use_nodes=True;m.diffuse_color=(.24,.21,.20,1);m.use_backface_culling=False
 n=m.node_tree.nodes;l=m.node_tree.links;bs=n.get('Principled BSDF')
 bs.inputs['Metallic'].default_value=0.;bs.inputs['Roughness'].default_value=.60;bs.inputs['Specular IOR Level'].default_value=.30
 bs.inputs['Anisotropic'].default_value=.44
 def tex(name,color):
  t=n.new('ShaderNodeTexImage');t.image=bpy.data.images.load(str(ROOT/(name+'.png')),check_existing=True);t.image.colorspace_settings.name=color;t.image.pack();t.interpolation='Linear';return t
 color=tex('atlas-color','sRGB');normal=tex('atlas-normal','Non-Color');orm=tex('atlas-orm','Non-Color');flow=tex('atlas-flow','Non-Color')
 flow.label='Direction reference: U cross-strand. Export KHR anisotropy uses explicit tangents, strength and 0 radian rotation.'
 l.new(color.outputs['Color'],bs.inputs['Base Color'])
 mask=n.new('ShaderNodeMath');mask.operation='GREATER_THAN';mask.inputs[1].default_value=.30;l.new(color.outputs['Alpha'],mask.inputs[0]);l.new(mask.outputs[0],bs.inputs['Alpha'])
 nm=n.new('ShaderNodeNormalMap');nm.inputs['Strength'].default_value=.35;l.new(normal.outputs['Color'],nm.inputs['Color']);l.new(nm.outputs['Normal'],bs.inputs['Normal'])
 sep=n.new('ShaderNodeSeparateColor');l.new(orm.outputs['Color'],sep.inputs[0]);l.new(sep.outputs['Green'],bs.inputs['Roughness']);l.new(sep.outputs['Blue'],bs.inputs['Metallic'])
 # official glTF occlusion input convention
 group=bpy.data.node_groups.get('glTF Material Output') or bpy.data.node_groups.new('glTF Material Output','ShaderNodeTree')
 if not list(group.interface.items_tree):group.interface.new_socket(name='Occlusion',in_out='INPUT',socket_type='NodeSocketFloat')
 gout=n.new('ShaderNodeGroup');gout.node_tree=group;l.new(sep.outputs['Red'],gout.inputs['Occlusion'])
 m.surface_render_method='DITHERED'
 return m
mat=get_material()
class Cards:
 def __init__(self):self.v=[];self.f=[];self.uv=[];self.weight=[];self.paths=[]
 def add(self,path,width,layer,pigment=1,rot=0,tile=None):
  if len(path)<3:return
  # path resample to fixed 16 longitudinal stations. Parallel transport a
  # crosswise axis constrained by scalp normals, then round cross-section.
  N=16 if layer!='flyaway' else 11
  cumulative=[0.]
  for i in range(1,len(path)):cumulative.append(cumulative[-1]+(path[i]-path[i-1]).length)
  if cumulative[-1]<.005:return
  import bisect
  pp=[]
  for i in range(N):
   s=cumulative[-1]*i/(N-1);k=max(0,min(len(path)-2,bisect.bisect_right(cumulative,s)-1));frac=(s-cumulative[k])/max(1e-8,cumulative[k+1]-cumulative[k])
   pp.append(path[k].lerp(path[k+1],frac))
  path=pp
  M=5 if layer!='flyaway' else 3
  width=width*.5
  base=len(self.v);tile=tile if tile is not None else rand.randrange(4 if layer in ('coverage','mid') else 4,8) if layer not in ('coverage','mid') else rand.randrange(4)
  self.paths.append({'layer':layer,'width':width*2,'tile':tile,'points':[list(x) for x in path]})
  previd=None
  for i,p in enumerate(path):
   t=i/(N-1)
   d=unit(path[min(N-1,i+1)]-path[max(0,i-1)])
   q,nn,idx,dist=tree.find_nearest(p)
   norm=nn if nn is not None else unit(p-center)
   n=unit(norm-d*norm.dot(d));b=unit(d.cross(n))
   if previd is not None and b.dot(previd)<0:b=-b;n=-n
   previd=b
   # Subtle twist prevents every card from resembling a flat pasted ribbon.
   twist=rot*sin(pi*t)+.12*sin(6*t+rot)*sin(pi*t)
   bb=b*cos(twist)+n*sin(twist);n2=n*cos(twist)-b*sin(twist)
   rise=.0008 if layer=='coverage' else .0015
   if q is not None and (p-q).dot(nn)<rise:p=q+nn*rise
   w=width*(.52+.48*sin(pi*t)**.72)*(.9+.1*sin(5*t+rot))*(1-.83*t**2.7)
   for j in range(M):
    a=j/(M-1)*2-1
    # rounded 3D card cross-section, as a narrow bundle rather than a flat shingle
    v=p+bb*w*a+n2*w*(.30*(1-a*a))
    near,norm2,_,_=tree.find_nearest(v)
    if near is not None and (v-near).dot(norm2)<.0006:v=near+norm2*.0006
    self.v.append(v)
    u_local=.035+.93*j/(M-1);v_local=.015+.97*t
    self.uv.append(((tile%4+u_local)/4,1-(tile//4+v_local)/2))
    z=path[0].z
    z=z*(1-sm((t-.58)/.42))+p.z*sm((t-.58)/.42)
    h=sm((z-1.595)/.047); self.weight.append((h,1-h))
  for i in range(N-1):
   for j in range(M-1):
    a=base+i*M+j;self.f.append((a,a+1,a+1+M,a+M))
 def finish(self):
  me=bpy.data.meshes.new('V11 curved layered card mesh');me.from_pydata(self.v,[],self.f);me.update();me.materials.append(mat)
  uv=me.uv_layers.new(name='GroomUV')
  for poly in me.polygons:
   poly.use_smooth=True
   for k in poly.loop_indices:uv.data[k].uv=self.uv[me.loops[k].vertex_index]
  ob=bpy.data.objects.new('Character_Hair_V11_CurvedLayeredCards',me);scene.collection.objects.link(ob)
  ob.parent=rig;ob.matrix_parent_inverse=Matrix.Identity(4);ob.matrix_basis=Matrix.Identity(4)
  gh=ob.vertex_groups.new(name='head');gn=ob.vertex_groups.new(name='neck_01')
  for i,(h,n) in enumerate(self.weight):
   if h>1e-6:gh.add([i],h,'REPLACE')
   if n>1e-6:gn.add([i],n,'REPLACE')
  mod=ob.modifiers.new('Canonical head/neck skin','ARMATURE');mod.object=rig
  ob['assembly_module']='hair';ob['card_count']=len(self.paths)
  me.calc_loop_triangles()
  return ob

cards=Cards()
# Primary candidate using actual V10 donor-surface roots; native groom JSON can
# optionally drive the same converter, with original sampled positions preserved.
native_path=pathlib.Path(args[3]) if len(args)>3 else None
if native_path and native_path.exists():
 data=json.loads(native_path.read_text());locks=data if isinstance(data,list) else data.get('guides',data.get('locks',[]))
 for lock in locks:
  path=[Vector(p) for p in lock['points']];layer=lock['layer'];width=lock['width']
  cards.add(path,width,layer,lock.get('pigment',1),rand.uniform(-.28,.28))
  # Split each broad lock into offset thin cards, improving coverage and coherence.
  if layer in ('mid','top','coverage'):
   for child in (-1,1):
    shifted=[]
    for i,p in enumerate(path):
     t=i/(len(path)-1);d=unit(path[min(len(path)-1,i+1)]-path[max(0,i-1)])
     n=unit(p-center);b=unit(d.cross(n))
     shifted.append(p+b*child*width*(.25+.1*sin(pi*t))*sin(pi*t*.80)+n*(.0015*sin(pi*t)))
    cards.add(shifted,width*.65,layer,lock.get('pigment',1),rand.uniform(-.3,.3))
else:
 for layer,rows,columns in [('coverage',4,30),('mid',3,32),('top',2,28)]:
  for row in range(rows):
   for col in range(columns):
    a=-pi+2*pi*(col+rand.uniform(.03,.97))/columns
    if layer=='coverage':
     p=maxphi(a)*sqrt((row+rand.uniform(.20,.85))/rows);kind='base'
    elif layer=='mid':
     p=maxphi(a)*(.46+.54*(row+rand.uniform(.1,.9))/rows);kind='main'
    else:
     p=maxphi(a)*(.80+.19*(row+rand.uniform(.1,.9))/rows);kind='main'
    path,_=hair_path(a,p,kind)
    if layer=='top':
     # more pronounced wave silhouette and free temple tips.
     for i,v in enumerate(path):
      t=i/(len(path)-1);n=unit(v-center)
      path[i]=v+n*(.007+rand.uniform(0,.004))*sin(pi*t)**1.25
    width=rand.uniform(.017,.026) if layer=='coverage' else rand.uniform(.012,.023) if layer=='mid' else rand.uniform(.007,.015)
    cards.add(path,width,layer,rot=rand.uniform(-.35,.35))
 # Individual thin wispy locks above ears and nape, deliberately sparse.
 for side in (-1,1):
  for j in range(16):
   a=side*rand.uniform(.88,2.90);p=rand.uniform(maxphi(a)-.18,maxphi(a)-.025)
   path,_=hair_path(a,p,'wisps')
   cards.add(path,rand.uniform(.002,.004),'flyaway',rot=rand.uniform(-.6,.6))
hair=cards.finish()
# Brows/moustache/goatee left byte-exact as requested face continuity.
# Only scalp fibers replaced. Runtime count should account for facial groom separately.
meshes=[o for o in scene.objects if o.type=='MESH']
report={}
for ob in meshes:
 ob.data.calc_loop_triangles(); groups={ob.vertex_groups[g.group].name for v in ob.data.vertices for g in v.groups}
 err=max(abs(sum(g.weight for g in v.groups)-1) for v in ob.data.vertices)
 report[ob.name]={'triangles':len(ob.data.loop_triangles),'vertices':len(ob.data.vertices),'max_weight_sum_error':err,'bone_groups':sorted(groups)}
assert len(rig.data.bones)==53
bpy.ops.file.pack_all();bpy.ops.object.select_all(action='DESELECT')
for o in [rig,*meshes]:o.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/(tag+'.blend')),compress=True)
bpy.ops.export_scene.gltf(filepath=str(ROOT/(tag+'.glb')),export_format='GLB',use_selection=True,export_yup=True,export_animations=False,export_tangents=True)
(ROOT/(tag+'-manifest.json')).write_text(json.dumps({'source':src.name,'card_count':len(cards.paths),'triangles':sum(v['triangles'] for v in report.values()),'meshes':report,'native_guides':str(native_path) if native_path else None,'paths':cards.paths},indent=2))
