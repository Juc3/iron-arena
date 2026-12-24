import bpy, numpy as np, math, os, json
from pathlib import Path
from mathutils import Vector
from mathutils.kdtree import KDTree
from mathutils.bvhtree import BVHTree
P=Path(__file__).parent; TEX=P.parent/'marshal-lab/authoring-source/regalia-assets'
body=bpy.data.objects['Marshal_Studio_ContinuousAnatomy']; rig=bpy.data.objects['MarshalStudio53Rig']
a=np.array([tuple(v.co) for v in body.data.vertices]); kd=KDTree(len(a))
for i,p in enumerate(a):kd.insert(Vector(p),i)
kd.balance()
bvh=BVHTree.FromObject(body,bpy.context.evaluated_depsgraph_get())
groups=[g.name for g in body.vertex_groups]; source=[{groups[g.group]:g.weight for g in v.groups if g.weight>.0001} for v in body.data.vertices]
created=[]
def mat(n,col,rough=.72,metal=0,texture=None,tint=None):
 m=bpy.data.materials.new(n);m.diffuse_color=(*col,1);m.use_nodes=True
 ns=m.node_tree.nodes;ls=m.node_tree.links;pr=ns.get('Principled BSDF');pr.inputs['Base Color'].default_value=(*col,1);pr.inputs['Roughness'].default_value=rough;pr.inputs['Metallic'].default_value=metal
 if texture:
  img=ns.new('ShaderNodeTexImage');img.image=bpy.data.images.load(str(TEX/(texture+'.jpg')),check_existing=True); img.image.pack()
  if tint:
   mix=ns.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1;mix.inputs[2].default_value=(*tint,1);ls.new(img.outputs['Color'],mix.inputs[1]);ls.new(mix.outputs['Color'],pr.inputs['Base Color'])
  else:ls.new(img.outputs['Color'],pr.inputs['Base Color'])
  fn=TEX/(texture+'-normal.png')
  if fn.exists():
   normal=ns.new('ShaderNodeTexImage');normal.image=bpy.data.images.load(str(fn),check_existing=True);normal.image.colorspace_settings.name='Non-Color';normal.image.pack()
   nm=ns.new('ShaderNodeNormalMap');nm.inputs['Strength'].default_value=.28;ls.new(normal.outputs['Color'],nm.inputs['Color']);ls.new(nm.outputs['Normal'],pr.inputs['Normal'])
 return m
leather=mat('Marshal | oiled black leather',(.033,.022,.014),.65,texture='leather',tint=(.48,.42,.40))
brown=mat('Marshal | worn edge leather',(.05,.03,.019),.7,texture='leather',tint=(.86,.77,.7))
sole=mat('Marshal | layered black sole',(.025,.020,.016),.8)
thread=mat('Marshal | seal brown stitching',(.115,.078,.036),.85)
brass=mat('Marshal | tarnished clasp',(.25,.15,.057),.45,.78)
black=mat('Marshal | ceremonial dark wool',(.023,.018,.018),.86,texture='cape-charcoal')
red=mat('Marshal | wine red lining',(.085,.014,.018),.82,texture='lining-oxblood')
garnet=mat('Marshal | old red wool',(.095,.018,.021),.83,texture='sash')
def weight(p,kind,side=None):
 x,y,z=p
 if kind=='mantle':
  t=max(0,min(1,(z-1.04)/.34)); # top connected to spine, hem follows pelvis and chest to avoid sliding 
  return {'pelvis':.32*(1-t),'spine_02':.68*(1-t)+.14*t,'spine_03':.86*t}
 if kind=='belt':return {'pelvis':.50,'spine_01':.50}
 pts=kd.find_n(Vector(p),5); w={}
 for _,i,d in pts:
  for k,v in source[i].items():w[k]=w.get(k,0)+v/((d+.002)**2)
 if kind=='boot':
  keep={'calf_'+side,'foot_'+side,'ball_'+side}
  w={k:v for k,v in w.items() if k in keep}
 if not w:return {'foot_'+side:1} if side else {'pelvis':1}
 return w
def mesh(name,vs,fs,uvs,materials,matids=None,kind='belt',side=None):
 me=bpy.data.meshes.new(name+'Mesh');me.from_pydata(vs,[],fs);me.update();ob=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(ob)
 for m in materials:me.materials.append(m)
 uv=me.uv_layers.new(name='UVMap')
 for poly in me.polygons:
  poly.use_smooth=True
  if matids:poly.material_index=matids[poly.index]
  for i in poly.loop_indices:uv.data[i].uv=uvs[me.loops[i].vertex_index]
 for i,p in enumerate(vs):
  ww=sorted([(k,v) for k,v in weight(p,kind,side).items() if v>1.e-8],key=lambda kv:-kv[1])[:4];s=sum(v for k,v in ww)
  for k,v in ww:
   g=ob.vertex_groups.get(k) or ob.vertex_groups.new(name=k);g.add([i],v/s,'REPLACE')
 mod=ob.modifiers.new('B2 garment armature','ARMATURE');mod.object=rig;ob.parent=rig
 created.append(ob);return ob
def hull(pts):
 p=sorted(set(map(tuple,pts.tolist())))
 def cr(o,a,b):return (a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0])
 l=[];h=[]
 for q in p:
  while len(l)>1 and cr(l[-2],l[-1],q)<=0:l.pop()
  l.append(q)
 for q in reversed(p):
  while len(h)>1 and cr(h[-2],h[-1],q)<=0:h.pop()
  h.append(q)
 return np.array(l[:-1]+h[:-1])
def radial(pts,n,margin):
 H=hull(pts);C=(H.min(0)+H.max(0))/2
 result=[]
 for j in range(n):
  th=2*math.pi*j/n;d=np.array([math.cos(th),math.sin(th)]);rr=[]
  for i in range(len(H)):
   A=H[i]-C;B=H[(i+1)%len(H)]-H[i];den=d[0]*B[1]-d[1]*B[0]
   if abs(den)>1e-10:
    t=(A[0]*B[1]-A[1]*B[0])/den;u=(A[0]*d[1]-A[1]*d[0])/den
    if -.00001<=u<=1.00001 and t>=0:rr.append(t)
  r=max(rr) if rr else 0
  result.append(C+d*(r+margin))
 return np.array(result)
def ringmesh(name,rings,zs,material,kind='boot',side=None,cap=True,scaleuv=1.):
 N=len(rings[0]); vs=[];uv=[];fs=[]
 for i,(r,z) in enumerate(zip(rings,zs)):
  for j,p in enumerate(r):vs.append((float(p[0]),float(p[1]),float(z if np.isscalar(z) else z[j])));uv.append((j/(N-1),i/(len(rings)-1)*scaleuv))
 for i in range(len(rings)-1):
  for j in range(N):fs.append((i*N+j,i*N+(j+1)%N,(i+1)*N+(j+1)%N,(i+1)*N+j))
 if cap:fs.extend([tuple(range(N-1,-1,-1)),tuple(range((len(rings)-1)*N,len(rings)*N))])
 return mesh(name,vs,fs,uv,[material],kind=kind,side=side)
N=80
def bodyring(z,sign,margin):
 pts=a[(a[:,0]*sign>.02)&(abs(a[:,2]-z)<.010),:2]
 return radial(pts,N,margin)
for side,sign in [('L',1),('R',-1)]:
 s=side.lower()
 footpts=a[(a[:,0]*sign>.02)&(a[:,2]<.054),:2]
 footoutline=radial(footpts,N,.010)
 # Outsole tracks the actual S-shaped footprint with separate bevel tiers and heel block.
 center=footoutline.mean(0);rr=[center+(footoutline-center)*f for f in [.965,1.035,1.044,1.002]]
 ringmesh('Marshal_Regalia_Boots_Sole_'+side,rr,[.000,.004,.015,.020],sole,side=s)
 zs=[.015,.022,.034,.045,.057,.070,.085,.1,.115,.135,.158,.181,.204,.23,.255,.28,.305,.33,.35,.367,.382]
 rings=[]
 for j,z in enumerate(zs):
  if z<.03:r=footoutline.copy()
  else:
   zz=max(.02,z-.010) if z<.10 else z
   r=bodyring(zz,sign,.013 if z<.15 else .023)
   if z<.045:r=.58*r+.42*footoutline
  # local ankle creases, subtle calf shaping and raised seam
  if .105<z<.23:
   C=r.mean(0)
   w=.0016*math.sin((z-.105)*math.pi*45)
   r+=(r-C)/np.maximum(np.linalg.norm(r-C,axis=1)[:,None],.001)*w
  rings.append(r)
 # Inner end turns inward at cuff, no sealed disk on open boot shaft
 cuff=rings[-1];C=cuff.mean(0);inner=C+(cuff-C)*.90
 ringmesh('Marshal_Regalia_Boots_Upper_'+side,rings+[inner,inner],[*zs,.382,.370],leather,side=s,cap=False)
 # welt around sole; upper shaft rolled border
 for tag,index,r0,z0,delta,m in [('Welt',0,footoutline,.017,.003,brown),('Cuff',-1,cuff,.376,.006,brown)]:
  c=r0.mean(0);d=(r0-c)/np.linalg.norm(r0-c,axis=1)[:,None]
  ringmesh('Marshal_Regalia_Boots_'+tag+'_'+side,[r0+d*.001,r0+d*delta,r0+d*.001],[z0-delta,z0,z0+delta],m,side=s,cap=False)
 # molded front seam, center ridge subtle only, stitching added on upper as small closed raised strip
 # boot bands form limited rear edge binding: not stacked rings across whole calf.
 r0=rings[13]; r1=rings[14]
 c=r0.mean(0);d=(r0-c)/np.linalg.norm(r0-c,axis=1)[:,None]
 ringmesh('Marshal_Regalia_Boots_Strap_'+side,[r0+d*.002,r0+d*.004,r1+d*.004,r1+d*.002],[.230,.233,.252,.255],brown,side=s,cap=False)
# Belt wraps exact waist, enough margin for fitted gambeson
zvals=[1.035,1.039,1.085,1.09];br=[]
for z in zvals:
 pts=a[(abs(a[:,2]-z)<.012)&(abs(a[:,0])<.22),:2];br.append(radial(pts,N,.022))
ringmesh('Marshal_Regalia_Belt_Main',br,zvals,leather,kind='belt',cap=False)
for tag,z in [('Lower',1.040),('Upper',1.085)]:
 pts=a[(abs(a[:,2]-z)<.012)&(abs(a[:,0])<.22),:2];r=radial(pts,N,.023);C=r.mean(0);d=(r-C)/np.linalg.norm(r-C,axis=1)[:,None]
 ringmesh('Marshal_Regalia_Belt_Edge_'+tag,[r,r+d*.0025,r],[z-.002,z,z+.002],brown,kind='belt',cap=False)
# forged open oval frame clasp using a rounded rectangular path, physically projecting in front
# plus a narrow keeper tongue which passes onto the leather band
def tube(name,path,r,material,kind='belt',side=None,closed=True):
 vs=[];uv=[];fs=[];J=10;L=len(path)
 for i,p in enumerate(path):
  p=Vector(p);t=Vector(path[(i+1)%L])-Vector(path[(i-1)%L]) if closed else Vector(path[min(i+1,L-1)])-Vector(path[max(0,i-1)])
  t.normalize();n=t.cross(Vector((0,1,0))).normalized();b=t.cross(n).normalized()
  for j in range(J):
   th=2*math.pi*j/J;v=p+r*(n*math.cos(th)+b*math.sin(th));vs.append(tuple(v));uv.append((i/max(1,L-1),j/(J-1)))
 for i in range(L if closed else L-1):
  for j in range(J):fs.append((i*J+j,i*J+(j+1)%J,((i+1)%L)*J+(j+1)%J,((i+1)%L)*J+j))
 if not closed:fs.extend([tuple(range(J-1,-1,-1)),tuple(range((L-1)*J,L*J))])
 return mesh(name,vs,fs,uv,[material],kind=kind,side=side)
front=min(min(r[:,1]) for r in br)-.003
path=[]
for j in range(64):
 t=2*math.pi*j/64; x=.043*math.copysign(abs(math.cos(t))**.43,math.cos(t));z=1.064+.023*math.copysign(abs(math.sin(t))**.43,math.sin(t));path.append((x,front-.004,z))
tube('Marshal_Regalia_Belt_Clasp',path,.0046,brass)
tube('Marshal_Regalia_Belt_ClaspTongue',[(-.035,front-.005,1.063),(.008,front-.010,1.064),(.031,front-.006,1.065)],.0032,brass,closed=False)
# cloak / mantle: backed by shoulder curve, real thickness and inward red lining.
# complex longitudinal drape, folded y surface with hem shortening at sides to protect arm clearance
U=98;V=58
def mantle_point(u,v):
 # top collar line over trapezius, wider shoulder ends; center hangs longer
 k=abs(u);x=u*(.197+.060*v)
 ztop=1.565-.062*k**1.8
 hem= .82+.34*k**2.4+.035*u+.015*math.sin(u*11)
 z=ztop*(1-v)+hem*v+.012*math.sin(u*20+v*3.0)*v**4
 # rear bias, top rests over shoulder/back, flare toward hem; amplitude grows with drape
 topy=.090-.03*k
 y=topy*(1-v)+(.172+.036*v)*v
 # y needs >= body back .119 through thorax; raise promptly from top to cover thick tunic
 y+=.054*math.sin(math.pi*min(v*.96,1))**.76
 y+= (.005+.014*v)*math.sin(u*math.pi*6.2+.55*math.sin(v*3.2)+u*v*1.2)
 hit=bvh.ray_cast(Vector((x,1.0,z)),Vector((0,-1,0)))[0]
 if hit is not None:
  y=max(y,hit.y+.023+.003*math.sin(u*17+v*3)**2)
 return (x,y,z)
def cloth(name,fn,nu,nv,out,inn,thick=.0035):
 vs=[];uv=[];fs=[];inds=[]
 for l in range(2):
  for i in range(nv+1):
   for j in range(nu+1):
    u=-1+2*j/nu;v=i/nv;x,y,z=fn(u,v);vs.append((x,y-l*thick,z));uv.append((j/nu,1-v))
 K=(nu+1)*(nv+1)
 for l in range(2):
  for i in range(nv):
   for j in range(nu):
    s=l*K+i*(nu+1)+j;f=(s,s+1,s+nu+2,s+nu+1)
    fs.append(f if l==0 else f[::-1]);inds.append(l)
 perimeter=list(range(nu+1))+[i*(nu+1)+nu for i in range(1,nv+1)]+[nv*(nu+1)+j for j in range(nu-1,-1,-1)]+[i*(nu+1) for i in range(nv-1,0,-1)]
 for a0,b0 in zip(perimeter,perimeter[1:]+perimeter[:1]):fs.append((a0,a0+K,b0+K,b0));inds.append(1)
 return mesh(name,vs,fs,uv,[out,inn],inds,kind='mantle')
cloth('Marshal_Regalia_Mantle_DrapedWool',mantle_point,U,V,black,red)
# red folded overlayer, an asymmetric hanging left shoulder panel; short sides expose visible red mantle
def panel(u,v):
 q=-.86+.41*(u+1)/2
 x,y,z=mantle_point(q,v*.79)
 return (x-.004,y+.009+.006*math.sin(u*math.pi*2)*v,z+.007)
cloth('Marshal_Regalia_Mantle_OxbloodPanel',panel,30,38,garnet,red,.003)
# visible front collar shoulder loops anchor the back mantle to jacket; use broad front fabric lobes with open center
# top fits over trapezius with continuous clasp-like front lapels, not long strips
for sign,tag in [(1,'L'),(-1,'R')]:
 def lapel(u,v):
  # across shoulder top then dip into breast, variable width. u across width
  c=.130-.012*v
  x=sign*(c+u*(.050-.022*v))
  angle=.45+2.65*v
  direction=Vector((0,math.cos(angle),math.sin(angle)))
  origin=Vector((x,0,1.40))
  hit=bvh.ray_cast(origin,direction)[0]
  # Cast from far outside back toward shoulder if center is outside at lateral edge.
  if hit is None:hit=bvh.ray_cast(origin+direction*.5,-direction)[0]
  if hit is None:hit=origin+direction*.12
  p=hit+direction*(.025+.005*math.sin(u*math.pi*2+v*3)**2)
  return tuple(p)
 cloth('Marshal_Regalia_Mantle_ShoulderFold_'+tag,lapel,30,24,garnet,red,.003)
# fix normals for all generated closed/open meshes; mesh surfaces oriented from geometric original
bpy.context.view_layer.update()
for o in created:
 bpy.context.view_layer.objects.active=o;o.select_set(True)
 for ob in bpy.context.selected_objects:
  if ob!=o:ob.select_set(False)
 bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT')
# record counts and coverage
out={'source':body.name,'rig':rig.name,'bones':len(rig.data.bones),'modules':[{ 'name':o.name,'vertices':len(o.data.vertices),'triangles':sum(len(p.vertices)-2 for p in o.data.polygons),'groups':[g.name for g in o.vertex_groups]} for o in created]}
(P/'report.json').write_text(json.dumps(out,indent=2))
bpy.ops.wm.save_as_mainfile(filepath=str(P/'regalia-v2.blend'))
# preview stage
scene=bpy.context.scene
def light(name,loc,power,size,color):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=color;o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,0,.98))-o.location).to_track_quat('-Z','Y').to_euler()
light('Key',(-2,-5,4),520,3.1,(1,.85,.72));light('Fill',(3,-2,2.8),280,3,(.69,.81,1));light('Rim',(2,4,3),620,2.7,(1,.76,.55));light('Rear Fill',(-2,4,2.6),330,2.7,(.76,.83,1))
scene.world=bpy.data.worlds.new('Preview World');scene.world.color=(.12,.12,.12)
cd=bpy.data.cameras.new('camera');cd.type='ORTHO';cd.ortho_scale=2.1;c=bpy.data.objects.new('camera',cd);scene.collection.objects.link(c);scene.camera=c
scene.render.engine='CYCLES';scene.cycles.samples=12;scene.cycles.use_denoising=False;scene.render.resolution_x=520;scene.render.resolution_y=720;scene.render.resolution_percentage=100;scene.view_settings.view_transform='AgX';scene.render.image_settings.file_format='PNG'
def render(name,loc,target=(0,0,.93),scale=2.15,px=(520,720)):
 c.location=loc;c.rotation_euler=(Vector(target)-c.location).to_track_quat('-Z','Y').to_euler();cd.ortho_scale=scale;scene.render.resolution_x=px[0];scene.render.resolution_y=px[1];scene.render.filepath=str(P/(name+'.png'));bpy.ops.render.render(write_still=True)
render('v2-front',(2.8,-5,1.45));render('v2-back',(2.6,5,1.50));render('v2-boots',(2.4,-4,.67),(.03,0,.20),.54,(620,560))
