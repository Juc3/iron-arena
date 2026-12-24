"""V11 master: editable native Curves on B3 face, primary lock layout + strand children.
Paths are exported as world-space center guides for an independently built card derivative.
"""
import bpy,math,pathlib,random,json,sys,numpy as np
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
from math import sin,cos,pi,exp,sqrt
ROOT=pathlib.Path(__file__).resolve().parent
src=ROOT.parent/'marshal-body-v10-release/head-b3-v8-combined.blend'
bpy.ops.wm.open_mainfile(filepath=str(src),load_ui=False,use_scripts=False)
head=bpy.data.objects['V10_HeadB_ElderDonor']; rig=bpy.data.objects['MarshalStudio53Rig'];scene=bpy.context.scene
cfg=json.loads((ROOT.parent/'marshal-body-v10-hair/candidate-b-groom-v8-landmarks.json').read_text());center=Vector(cfg['center'])
verts=[head.matrix_world@v.co for v in head.data.vertices]
tree=BVHTree.FromPolygons(verts,[tuple(p.vertices) for p in head.data.polygons if (head.matrix_world@p.center).z>1.525])
r=random.Random(620311)
def sm(t): t=max(0,min(1,t));return t*t*(3-2*t)
def unit(v): return v.normalized() if v.length>1e-8 else Vector((0,0,1))
def sph(a,p):return Vector((sin(a)*sin(p),-cos(a)*sin(p),cos(p)))
def scalp(d):
 q,n,*_=tree.ray_cast(center+d*.5,-d,.6)
 return (q,n) if q is not None else (center+d*.095,d)
def maxphi(a):
 b=abs(a)
 front=1.03+.045*exp(-((a+.12)/.23)**2)-.20*exp(-((a-.77)/.38)**2)-.17*exp(-((a+.78)/.31)**2)+.015*sin(22*a)
 if b<.90:return front
 if b<1.52:return .89+.50*sm((b-.90)/.62)
 if b<2.25:return 1.39+.60*sm((b-1.52)/.73)
 return 1.99+.14*sm((b-2.25)/.89)
def outside(v,minclear=.0004):
 q,n,*_=tree.find_nearest(v)
 if q is not None and (v-q).dot(n)<minclear:return q+n*minclear
 return v
def bend(a,p,sweep,lift,wave,phase,side,drop,layer,N=22):
 d=sph(a,p); dirs=[d]
 for i in range(N-1):
  t=i/(N-1)
  back=sm((d.y+.05)/.86)
  # Intentional region-dependent hair direction, with a broad S-wave and alternating asymmetry.
  bias=side*(.32+.24*sm((abs(d.x)-.18)/.5))+.11
  target=Vector((bias+.30*sin(phase+6*t),1-.50*back,.12-.87*back))
  f=unit(target-d*target.dot(d));d=unit(d+f*sweep/(N-1))
  if d.z<-.69 and d.y>0:d.z=-.69;d=unit(d)
  dirs.append(d)
 points=[];norms=[]
 for i,d in enumerate(dirs):
  t=i/(N-1);pt,n=scalp(d)
  dh=unit(dirs[min(i+1,N-1)]-dirs[max(i-1,0)]);ax=unit(n.cross(dh))
  h=(.0006+lift*sin(pi*t)**.78)
  # Side waves bow out between roots and tip. Forelocks lift high into an irregular crown.
  v=pt+n*h+ax*wave*sin(phase+t*7.5)*sin(pi*t)
  if layer!='coverage':
   w=sm((t-.48)/.52)
   v+=Vector((side*(.006+.012*abs(sin(a))),.012,-drop))*w
  v.z=max(1.604,v.z)
  points.append(outside(v));norms.append(n)
 for _ in range(2):
  points=[points[0]]+[outside((points[j-1]+2*points[j]+points[j+1])*.25) for j in range(1,N-1)]+[points[-1]]
 return points,norms
guides=[]
def add(a,p,zone,layer,width,sweep,lift,wave,phase,side,drop,pigment):
 points,norms=bend(a,p,sweep,lift,wave,phase,side,drop,layer)
 guides.append(dict(points=[list(p) for p in points],normals=[list(n) for n in norms],width=width,layer=layer,zone=zone,pigment=pigment,a=a,p=p))
# Dedicated wide undergrowth guides arranged concentrically; short, lower volume.
for row,count in [(.12,6),(.34,12),(.58,16),(.82,22),(.96,25)]:
 for i in range(count):
  a=-pi+2*pi*(i+.5*(row<.8))/count
  p=maxphi(a)*row
  add(a,p,'foundation','coverage',r.uniform(.019,.030),r.uniform(.72,1.16),r.uniform(.002,.006),r.uniform(.001,.003),r.uniform(0,2*pi),-1 if a<0 else 1,0,r.uniform(.08,.16))
# Deliberate crown part and asymmetry: distinct large front locks rising over scalp.
for i,(a,p,side) in enumerate([(-.65,.82,-1),(-.5,.94,-1),(-.32,.96,-1),(-.1,1.01,-1),(.08,1.0,1),(.25,.95,1),(.43,.88,1),(.60,.80,1),(-.48,.62,-1),(-.20,.49,-1),(.17,.48,1),(.45,.57,1)]):
 add(a,p,'forelock' if i<8 else 'crown','top',r.uniform(.023,.033),r.uniform(1.24,1.63),r.uniform(.008,.015),r.uniform(.004,.007),r.uniform(0,2*pi),side,r.uniform(.005,.019),r.uniform(.25,.50))
# Layered broad temporal waves; deliberately uneven heights and terminal lengths above/behind ears.
for side in (-1,1):
 for i,(a,frac) in enumerate([(.83,.84),(1.04,.95),(1.23,.90),(1.42,.82),(1.58,.82),(1.67,.57),(1.89,.77),(2.1,.84),(2.28,.74)]):
  add(side*a,maxphi(a)*frac,'temple' if i<6 else 'occipital','top' if i<6 else 'mid',r.uniform(.020,.029),r.uniform(.95,1.39),r.uniform(.008,.019),r.uniform(.004,.008),r.uniform(0,2*pi),side,r.uniform(.012,.030),r.uniform(.18,.45))
# Modest posterior sweep. Avoid a sharp nape sheet; each end at a different height.
for i in range(12):
 a=1.8+(i%6)*.22
 if i>=6:a=-a
 p=maxphi(a)*r.uniform(.50,.78)
 add(a,p,'nape','mid',r.uniform(.020,.030),r.uniform(.69,1.04),r.uniform(.008,.016),r.uniform(.004,.008),r.uniform(0,2*pi),-1 if a<0 else 1,r.uniform(.013,.027),r.uniform(.15,.30))
(ROOT/'guide-locks-v2.json').write_text(json.dumps(guides,indent=1))
print('GUIDE LOCKS READY',len(guides),flush=True)
if '--guides-only' in sys.argv:raise SystemExit
# Native curves with per-point radius; source guides retained as independent editable Curves object.
def material(name,dark,light):
 m=bpy.data.materials.new(name);m.use_nodes=True;t=m.node_tree;t.nodes.clear()
 out=t.nodes.new('ShaderNodeOutputMaterial');bs=t.nodes.new('ShaderNodeBsdfHairPrincipled');bs.parametrization='COLOR';bs.inputs['Roughness'].default_value=.47;bs.inputs['Radial Roughness'].default_value=.55;bs.inputs['Random Roughness'].default_value=.13
 hair=t.nodes.new('ShaderNodeHairInfo');ramp=t.nodes.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].color=(*dark,1);ramp.color_ramp.elements[1].color=(*light,1);ramp.color_ramp.elements[1].position=.65
 t.links.new(hair.outputs['Intercept'],ramp.inputs[0]);t.links.new(ramp.outputs[0],bs.inputs['Color']);t.links.new(bs.outputs[0],out.inputs[0]);return m
mats=[material('Groom V11 | charcoal undercoat',(.045,.039,.034),(.14,.12,.103)),material('Groom V11 | weathered grey',(.09,.073,.064),(.33,.29,.25)),material('Groom V11 | silver',(.13,.115,.103),(.60,.55,.49)),material('Groom V11 | pale wisps',(.19,.17,.15),(.76,.70,.62))]
def make_curves(name,paths,rads,matidx,hide=False):
 c=bpy.data.hair_curves.new(name);c.add_curves([len(p) for p in paths])
 c.position_data.foreach_set('vector',np.asarray([v for p in paths for v in p],dtype=np.float32).reshape(-1))
 rad=c.attributes.new('radius','FLOAT','POINT');rad.data.foreach_set('value',np.asarray([v for p in rads for v in p],dtype=np.float32))
 for m in mats:c.materials.append(m)
 ids=c.attributes.new('material_index','INT','CURVE');ids.data.foreach_set('value',np.array(matidx,dtype=np.int32))
 ob=bpy.data.objects.new(name,c);scene.collection.objects.link(ob);ob.hide_render=hide;ob.hide_set(hide)
 ob['groom_role']='native guide center paths' if hide else 'editable physical strand curves'
 ob['canonical head rig']='MarshalStudio53Rig; bind pose; runtime skinning separate'
 return ob
guide_paths=[[Vector(p) for p in g['points']] for g in guides]
make_curves('V11_PRIMARY_GUIDES_editable',guide_paths,[[.00035]*len(p) for p in guide_paths],[2]*len(guides),hide=True)
paths=[];rads=[];indices=[]
for j,g in enumerate(guides):
 pts=guide_paths[j];norms=[Vector(n) for n in g['normals']];N=len(pts)
 # Child clumps: multiple correlated ribbon tubes, with handful of widely spaced fine wisps.
 count=120 if g['layer']=='coverage' else 250
 for k in range(count):
  offset=r.uniform(-1,1);along=r.uniform(-1,1);sub=int(r.random()*5)/4-.5
  frac=r.uniform(.78,1.0) if g['layer']!='coverage' else r.uniform(.85,1)
  jitter=r.uniform(-.0018,.002);flare=r.uniform(.001,.005) if g['layer']!='coverage' else .0004
  pg=[];rad=[];N2=max(11,int(N*frac))
  for i in range(N2):
   t=i/(N2-1);s=t*frac*(N-1);ix=min(N-2,int(s));a=s-ix
   p=pts[ix].lerp(pts[ix+1],a);n=unit(norms[ix].lerp(norms[ix+1],a));d=unit(pts[min(ix+2,N-1)]-pts[max(0,ix-1)]);ax=unit(n.cross(d))
   # Wide patch at root, narrow grouped midshaft and feathered ends.
   w=g['width']*.5*(.78-.10*sin(pi*t)+.28*t)
   shift=offset*w+sub*.0025*sin(pi*t)+.0018*sin(k*.17+t*6)*sin(pi*t) + along*.0035*sm((t-.52)/.48)
   v=p+ax*shift+d*(along*g['width']*.28*(1-sm(t/.6)))+n*(max(0,1-offset*offset)*(.0011+flare*sin(pi*t))+jitter*sin(pi*t))
   if i==0:
    q,n0,*_=tree.find_nearest(v);v=q+n0*.000035
   else:v=outside(v,.00028)
   pg.append(v);rr=(.000072 if g['layer']=='coverage' else .000075)*r.uniform(.90,1.10)
   rad.append(rr*(.74+.26*sin(pi*t))*(1-.91*t**2.3))
  paths.append(pg);rads.append(rad)
  q=r.random()
  indices.append((0 if q<.65 else 1) if g['layer']=='coverage' else (1 if q<.32 else 2 if q<.93 else 3))
# Native actual strands can be rendered independently of the runtime card derivative.
for o in list(scene.objects):
 if o.name=='Character_Hair_V10_SweptFibers':bpy.data.objects.remove(o,do_unlink=True)
make_curves('V11_NATIVE_CURVES_SILVER_GROOM',paths,rads,indices)
# Pack all original assets and preserve exact face/eyes/rig objects.
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'marshal-native-v11-v2.blend'),compress=True)
(ROOT/'native-report-v2.json').write_text(json.dumps({'guide_count':len(guides),'native_curves':len(paths),'curve_points':sum(map(len,paths)),'source':str(src.name),'face_changed':False,'rig_changed':False,'beard':'V10 baseline retained for separate grooming specialist', 'native_renderer':'Cycles, Principled Hair'},indent=2))
print('NATIVE MASTER READY',len(paths),flush=True)
