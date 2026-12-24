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
src=pathlib.Path(args[0]) if args else ROOT.parent/'marshal-body-v8-assembly/marshal-armored-v8.blend'
tag=args[1] if len(args)>1 else 'method-prototype'
headname=args[2] if len(args)>2 else 'Body_Inspection'
bpy.ops.wm.open_mainfile(filepath=str(src),load_ui=False,use_scripts=False)
scene=bpy.context.scene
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
# Single opaque, rough anisotropic hair material with per-vertex salt-and-pepper
# color/root gradient. glTF vertex colors survive intact; no alpha sorting.
def hairmat(name,rough):
 m=bpy.data.materials.new(name);m.use_nodes=True;m.diffuse_color=(.20,.18,.16,1)
 n=m.node_tree.nodes;l=m.node_tree.links;bs=n.get('Principled BSDF');bs.inputs['Roughness'].default_value=rough;bs.inputs['Specular IOR Level'].default_value=.25
 if 'Anisotropic IOR Level'in bs.inputs:bs.inputs['Anisotropic IOR Level'].default_value=.23
 v=n.new('ShaderNodeVertexColor');v.layer_name='FiberPigment';l.new(v.outputs['Color'],bs.inputs['Base Color'])
 return m
mat=hairmat('V10 ash silver individual fiber pigment',.57)
def color_seed(isbeard=False):
 # Grey white with distinct dark roots; muted rather than white ink outlines.
 r=rand.random()
 if r<.17:val=rand.uniform(.09,.18)
 elif r<.60:val=rand.uniform(.19,.35)
 else:val=rand.uniform(.35,.56)
 if isbeard:val*=rand.uniform(.96,1.28)
 warm=rand.uniform(.98,1.12)
 return val,warm
class Fibers:
 def __init__(self,name):self.name=name;self.v=[];self.f=[];self.c=[];self.weights=[];self.root_count=0;self.paths=[]
 def add(self,path,radius,pigment,kind='hair'):
  # A true three-sided tapering cylindrical ribbon bundle. No cutout material,
  # each fiber independently shaped, 3D silhouette from any angle.
  self.paths.append([tuple(p) for p in path]);self.root_count+=1
  base=len(self.v);N=len(path);val,warm=pigment
  frames=[]
  for i,p in enumerate(path):
   if kind=='hair':
    q,nn,idx,dist=tree.find_nearest(p)
    if q is not None and (p-q).dot(nn)<.0011:p=q+nn*.0011
   t=i/(N-1)
   d=unit(path[min(N-1,i+1)]-path[max(0,i-1)])
   q=path[i]-center
   n=unit(q-d*q.dot(d))
   if n.length<.01:n=unit(Vector((0,0,1)).cross(d))
   b=unit(d.cross(n))
   rad=radius*(.65+.35*sin(pi*t))*(1-.92*t**2.3)
   if i==N-1:rad=radius*.055
   tone=val*(.43+.57*sm(t/.46))*(.94+.06*sin(6*t))
   if kind=='beard':
    tone=val*.78*(.35+.65*sm(t/.62))
   elif kind=='brow':
    tone=val*.70*(.51+.49*sm(t/.50))
   elif kind=='moustache':
    tone=val*.92*(.48+.52*sm(t/.55))
   # Head roots follow exact head; neck blended flexible lower tips only when
   # they approach the collar. No new bones, no body topology changes.
   # Match B3 donor neck transition, not an arbitrary beard-to-neck bias.
   # Beard carried rigidly with its individual follicle; free nape tips follow
   # neck transition smoothly rather than cut through gorget during pitch.
   z=path[0].z
   blend=1.0
   if kind=='hair':
    z=path[0].z*(1-sm((t-.52)/.48))+p.z*sm((t-.52)/.48)
   h=sm((z-1.595)/.047)
   q=sm((z-1.548)/.055)
   if kind in ('brow','moustache'):h=1.
   neck=(h,(1-h)*(1-q),(1-h)*q)
   for j in range(3):
    a=j*2*pi/3;self.v.append(p+(n*cos(a)+b*sin(a))*rad)
    self.c.append((tone*warm,tone,tone*(2-warm)*1.035,1))
    self.weights.append(neck)
  for i in range(N-1):
   a=base+3*i
   for j in range(3):self.f.append((a+j,a+(j+1)%3,a+3+(j+1)%3,a+3+j))
  self.f.append((base+2,base+1,base));a=base+3*(N-1);self.f.append((a,a+1,a+2))
 def finish(self):
  me=bpy.data.meshes.new(self.name+' FiberMesh');me.from_pydata(self.v,[],self.f);me.update()
  ob=bpy.data.objects.new(self.name,me);scene.collection.objects.link(ob);me.materials.append(mat)
  attr=me.color_attributes.new(name='FiberPigment',type='FLOAT_COLOR',domain='POINT');me.color_attributes.active_color=attr
  ca=np.array(self.c,dtype=np.float32);attr.data.foreach_set('color',ca.reshape(-1))
  for f in me.polygons:f.use_smooth=True
  if rig:
   ob.parent=rig;ob.matrix_parent_inverse=Matrix.Identity(4);ob.matrix_basis=Matrix.Identity(4)
   gh=ob.vertex_groups.new(name='head');gn=ob.vertex_groups.new(name='neck_01');g2=ob.vertex_groups.new(name='neck_02') if rig.data.bones.get('neck_02') else gn
   for i,(wh,w1,w2) in enumerate(self.weights):
    if wh>1e-6:gh.add([i],wh,'REPLACE')
    if g2==gn:
     if w1+w2>1e-6:gn.add([i],w1+w2,'REPLACE')
    else:
     if w1>1e-6:gn.add([i],w1,'REPLACE')
     if w2>1e-6:g2.add([i],w2,'REPLACE')
   m=ob.modifiers.new('Canonical head/neck skin','ARMATURE');m.object=rig
  ob['fiber_count']=self.root_count;ob['assembly_module']='hair' if 'Hair' in self.name else 'beard'
  return ob
hair=Fibers('Character_Hair_V10_SweptFibers')
# Stratified roots, dark subordinate undergrowth and broad-to-fine layered
# primary fibers. No random clump spike starts and no dorsal bald seam.
for kind,rows,columns in [('base',8,68),('main',12,144),('wisps',4,30)]:
 for row in range(rows):
  for col in range(columns):
   theta=-pi+2*pi*(col+rand.random())/columns
   phi=maxphi(theta)*sqrt((row+rand.random())/rows)
   if row>=rows-2:phi*=rand.uniform(.94,1.06)
   # softly thin at naturally receded hairline
   if row==rows-1 and rand.random()<.30:continue
   path,ns=hair_path(theta,phi,kind)
   if kind=='base':radius=rand.uniform(.00046,.00083)*scl
   elif kind=='main':radius=rand.uniform(.00030,.00061)*scl
   else:radius=rand.uniform(.00013,.00024)*scl
   pigment=color_seed()
   if kind=='base':pigment=(pigment[0]*.59,pigment[1])
   hair.add(path,radius,pigment)
# Sparse trailing temple locks grow from attached roots above the ears and sweep
# laterally rearward. This breaks the smooth exposed hairline without covering eyes.
for side in (-1,1):
 for i in range(95):
  a=side*rand.uniform(.96,1.53)
  p0=rand.uniform(maxphi(a)-.16,maxphi(a)-.035)
  d0=sph(a,p0);pt,n=scalp(d0)
  yshift=rand.uniform(.025,.054);drop=rand.uniform(.032,.075)
  side_shift=rand.uniform(.003,.012)
  path=[]
  phase=rand.uniform(-.8,.8)
  for k in range(12):
   t=k/11;v=pt+n*(.0005+(.009+side_shift)*sin(pi*t*.82))+Vector((side*(.010*sin(pi*t*.78)+.002*sin(5*t+phase)*sin(pi*t)),yshift*t,-drop*t**1.22))
   q,nn,idx,dist=tree.find_nearest(v)
   if q is not None and (v-q).dot(nn)<.001:v=q+nn*.001
   path.append(v)
  hair.add(path,rand.uniform(.00018,.00042)*scl,color_seed())
hair_obj=hair.finish()
# Real fine facial hairs grown from contiguous mandibular edge/chin.
# Low cheeks remain visible, never isolated diagonal 'paint' arrows.
beard=Fibers('Character_Beard_V10_FineJawFibers')
moustache=Fibers('Character_Beard_V10_MoustacheFibers')
brow=Fibers('Character_Hair_V10_BrowFibers')
def face_fiber(target,x,z,tx,tz,length,kind,rad,pig):
 res=face(x,z)
 if res is None:return
 p0,n0=res
 pts=[];N=9 if kind=='beard' else 7
 phase=rand.uniform(0,2*pi)
 for i in range(N):
  t=i/(N-1);xx=x+(tx-x)*t;zz=z+(tz-z)*t
  if zz<cfg['chin']+.003:
   q=face(xx,cfg['chin']+.003)
   if q is None:q=(p0,n0)
   p,n=q;p.z=zz
   p.y-=.004*sm((cfg['chin']+.003-zz)/(.018*scl))
  else:
   q=face(xx,zz);p,n=q if q is not None else (p0,n0)
  off=.00022+length*sin(pi*t*.78)
  p+=n*off;p.x+=.0006*sin(phase+t*8)*sin(pi*t)
  pts.append(p)
 target.add(pts,rad,pig,kind)
jw=cfg['jaw_width'];chin=cfg['chin'];mouth=cfg['mouth_z'];browz=cfg['brow_z'];msz=cfg['moustache_z']
# sparse sideburns at temple transitioning toward jaw; strands not chunky cheek strips
for side in (-1,1):
 for i in range(0):
  f=rand.random();x=side*(jw*(.72+.27*f)+rand.uniform(-.004,.004)*scl)
  z=chin+.084*scl+.027*scl*f+rand.uniform(-.005,.005)*scl
  # only the low angular mandibular region is occupied; skin remains readable.
  tx=x*rand.uniform(.82,.97);tz=z-rand.uniform(.007,.023)*scl
  face_fiber(beard,x,z,tx,max(chin-.004*scl,tz),rand.uniform(.0017,.0044)*scl,'beard',rand.uniform(.00010,.00023)*scl,color_seed(True))
for i in range(850):
 x=rand.uniform(-.54*jw,.54*jw)
 a=abs(x)/(.56*jw)
 if rand.random()<.37*a**1.5:continue
 # Follicles thin gradually at irregular scalloped upper and lateral growth
 # edge; no straight rectangular row. Top scattered darker fine stubble joins
 # the denser center/lower chin. Natural root-height variation independent tip.
 low=chin+.0035*scl+.007*scl*a**1.5
 high=chin+scl*(.027-.011*a**1.7+.0025*sin(55*x/.025)*sin(pi*a))
 f=rand.random()
 if f>.54 and rand.random()<.62*sm((f-.54)/.46):continue
 z=low+(high-low)*f
 if z>mouth-.007*scl:z=mouth-.009*scl
 tx=x*rand.uniform(.51,.97)+rand.uniform(-.0032,.0032)*scl;tz=chin-.023*scl*(1-a)**.86+rand.uniform(-.004,.014)*scl
 if a>.77:tz=max(chin-.002*scl,tz)
 length=rand.uniform(.0018,.0065)*scl*(1+.45*(1-a))
 face_fiber(beard,x,z,tx,tz,length,'beard',rand.uniform(.000068,.00017)*scl*(1-.40*sm((f-.50)/.50)),color_seed(True))
for side in (-1,1):
 for i in range(155):
  x=side*rand.uniform(.0017*scl,.032*scl)
  z=msz+(.002-.006*(abs(x)/(.032*scl))**1.3)*scl+rand.uniform(-.002,.0025)*scl
  tx=x+side*rand.uniform(.003,.007)*scl
  tz=z-rand.uniform(.003,.007)*scl*sm(abs(x)/(.024*scl)+.3)
  face_fiber(moustache,x,z,tx,tz,rand.uniform(.001,.0028)*scl,'moustache',rand.uniform(.00009,.00018)*scl,color_seed(True))
 for i in range(115):
  x=side*rand.uniform(.014,.061)*scl
  z=browz+.005*exp(-((abs(x)-.035*scl)/(.022*scl))**2)*scl+rand.uniform(-.0024,.0024)*scl
  tx=x+side*rand.uniform(.003,.010)*scl;tz=z+rand.uniform(-.0018,.0028)*scl
  c=color_seed(True);c=(c[0]*.92,c[1])
  face_fiber(brow,x,z,tx,tz,rand.uniform(.0006,.0018)*scl,'brow',rand.uniform(.000075,.00016)*scl,c)
objs=[hair_obj,beard.finish(),moustache.finish(),brow.finish()]
# Preserve editable guide paths as external JSON for artist iteration; optional lower
# density by deterministic strand subset can use same seed/guide parameters later.
meta={o.name:{'fibers':o['fiber_count'],'vertices':len(o.data.vertices),'triangles':sum(len(p.vertices)-2 for p in o.data.polygons)}for o in objs}
(ROOT/(tag+'-manifest.json')).write_text(json.dumps({'source':str(src.name),'head':headname,'config':cfg,'guide_cells':len(guide),'objects':meta,'material':'per-vertex opaque rough physical fibers; no alpha cards'},indent=2))
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/(tag+'.blend')))
if rig:
 bpy.ops.object.select_all(action='DESELECT');rig.select_set(True)
 for o in objs:o.select_set(True)
 bpy.context.view_layer.objects.active=rig
 bpy.ops.export_scene.gltf(filepath=str(ROOT/(tag+'.glb')),export_format='GLB',use_selection=True,export_yup=True,export_animations=False)
