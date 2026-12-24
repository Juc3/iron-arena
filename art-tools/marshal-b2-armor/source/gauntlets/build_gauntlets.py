import bpy, math, pathlib, json, numpy as np, collections
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
root=pathlib.Path(__file__).resolve().parent
bpy.ops.wm.open_mainfile(filepath=str(root.parent/'marshal-body-v7-assembly/marshal-clothed-v1.blend'),use_scripts=False)
rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
body=bpy.data.objects['Body_Inspection'];skin=bpy.data.objects['Body_ClothedSkin']
body.data.calc_loop_triangles()
V=np.array([v.co for v in body.data.vertices]);N=np.array([v.normal for v in body.data.vertices]);F=np.array([t.vertices[:] for t in body.data.loop_triangles])
names=[g.name for g in body.vertex_groups];ind={n:i for i,n in enumerate(names)};W=np.zeros((len(V),len(names)),np.float32)
for v in body.data.vertices:
 for g in v.groups:W[v.index,g.group]=g.weight
cent=V[F].mean(1);fn=N[F].mean(1)
X=[Vector(v) for v in V];tree=BVHTree.FromPolygons(X,F.tolist(),all_triangles=True)
collection=bpy.data.collections.new('V8 Articulated Gauntlets');bpy.context.scene.collection.children.link(collection)
prefix='Armor_Gauntlets_'
modules=[];meta=[]
# Four portable PBR materials with vertex-color metal patination. No unsupported procedural graph or external texture.
def mat(name,col,metal,rough,vc=True):
 m=bpy.data.materials.new(name);m.use_nodes=True;m.diffuse_color=(*col,1)
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*col,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 if vc:
  node=m.node_tree.nodes.new('ShaderNodeVertexColor');node.layer_name='ForgedColor';m.node_tree.links.new(node.outputs['Color'],p.inputs['Base Color'])
 return m
gun=mat('GAUNTLET / night-forged tempered steel',(.060,.072,.087),.88,.47)
rim=mat('GAUNTLET / tarnished brass chased edge',(.27,.145,.060),.73,.51)
dark=mat('GAUNTLET / dark iron plate underside',(.026,.030,.036),.68,.56)
leather=mat('GAUNTLET / oiled charcoal calf glove',(.0022,.0028,.0035),.0,.82)
# portable packed texture: generated height from low-amplitude multi-scale grain, tangent-space normal. Material uses optional texture.
rng=np.random.default_rng(512)
def make_noise(name,grain):
 n=256;x,y=np.meshgrid(np.arange(n)/n,np.arange(n)/n);h=np.zeros((n,n))
 for scale,amp in [(5,.33),(11,.23),(23,.17),(49,.09),(93,.035)]:
  a=rng.uniform(0,math.tau,3);h+=amp*(np.sin(math.tau*scale*x+a[0])+np.cos(math.tau*(scale-1)*y+a[1])+np.cos(math.tau*(scale+2)*(x+y)+a[2]))/3
 h+=rng.normal(0,.055,(n,n))
 gx=np.roll(h,-1,1)-np.roll(h,1,1);gy=np.roll(h,-1,0)-np.roll(h,1,0)
 vec=np.dstack([-gx*grain,-gy*grain,np.ones_like(h)]);vec/=np.linalg.norm(vec,axis=2)[:,:,None]
 p=np.concatenate([vec*.5+.5,np.ones((n,n,1))],axis=2).astype(np.float32)
 image=bpy.data.images.new(name,width=n,height=n,alpha=False);image.colorspace_settings.name='Non-Color';image.pixels.foreach_set(p.ravel());image.pack()
 return image
metalnorm=make_noise('GAUNTLET steel microforge normal 256',.38)
leathernorm=make_noise('GAUNTLET hide grain normal 256',.72)
for m,im,st in [(gun,metalnorm,.35),(rim,metalnorm,.24),(dark,metalnorm,.25),(leather,leathernorm,.30)]:
 nt=m.node_tree;tx=nt.nodes.new('ShaderNodeTexImage');tx.image=im;nm=nt.nodes.new('ShaderNodeNormalMap');nm.inputs['Strength'].default_value=st;nt.links.new(tx.outputs['Color'],nm.inputs['Color']);nt.links.new(nm.outputs['Normal'],nt.nodes.get('Principled BSDF').inputs['Normal'])
# Generic assembly meshes use explicit identity, one shared named skin, stable UV coordinates.
def make(name,verts,faces,mats,mi=None,weights=None,bone=None,uv=None,kind='rigid',record=None,colors=None):
 m=bpy.data.meshes.new(name);m.from_pydata([tuple(v)for v in verts],[],[tuple(f)for f in faces]);m.update()
 o=bpy.data.objects.new(prefix+name,m);collection.objects.link(o);o.parent=rig;o.matrix_parent_inverse=Matrix.Identity(4);o.matrix_basis=Matrix.Identity(4)
 for ma in mats:m.materials.append(ma)
 for p in m.polygons:p.use_smooth=True;p.material_index=mi[p.index] if mi is not None else 0
 attr=m.color_attributes.new(name='ForgedColor',type='FLOAT_COLOR',domain='POINT');m.color_attributes.active_color=attr
 uvlay=m.uv_layers.new(name='UVMap');vv=np.array(verts)
 # mapping in object-space dorsal projection, per-vertex deterministic material color.
 if uv is None:
  uv=np.c_[(vv[:,1]*30)%1,(vv[:,2]*30)%1]
 for p in m.polygons:
  for l in p.loop_indices:uvlay.data[l].uv=uv[m.loops[l].vertex_index]
 for i,v in enumerate(vv):
  if colors is not None:c=colors[i]
  elif mats[0]==leather:
   q=.83+.17*math.sin(v[0]*881+v[1]*721+v[2]*923);c=(.0022*q,.0028*q,.0035*q,1)
  else:
   q=.80+.20*math.sin(v[0]*1370+v[1]*869+v[2]*391);c=(.070*q,.078*q,.092*q,1)
  attr.data[i].color=c
 if bone:
  g=o.vertex_groups.new(name=bone);g.add(list(range(len(verts))),1,'REPLACE')
 else:
  used=np.where(np.max(weights,axis=0)>1e-7)[0]
  for j in used:
   group=o.vertex_groups.new(name=names[j])
   for i in np.where(weights[:,j]>1e-7)[0]:group.add([int(i)],float(weights[i,j]),'REPLACE')
 mod=o.modifiers.new('Same V7 skeleton skin','ARMATURE');mod.object=rig;mod.use_deform_preserve_volume=False
 modules.append(o);meta.append({'name':o.name,'kind':kind,'bone':bone,'vertices':len(verts),'faces':len(faces),'material_names':[ma.name for ma in mats],**(record or {})});return o
# Source connected surface patch. Use topology-exact gloves, all digits, smooth leather offset ~2mm.
def component(ids):
 if not len(ids):return np.array([],int)
 edge_map=collections.defaultdict(list)
 for i in ids:
  a,b,c=F[i]
  for e in [(a,b),(a,c),(b,c)]:edge_map[tuple(sorted(e))].append(int(i))
 adj=collections.defaultdict(set)
 for group in edge_map.values():
  for j in group:adj[j].update(group)
 unseen=set(int(i)for i in ids);best=[]
 while unseen:
  a=unseen.pop();co=[a];stack=[a]
  while stack:
   a=stack.pop()
   for j in adj[a]:
    if j in unseen:unseen.remove(j);co.append(j);stack.append(j)
  if len(co)>len(best):best=co
 return np.array(best,int)
def patch_geometry(ids):
 ff=F[ids];ui=np.unique(ff);idx={int(v):i for i,v in enumerate(ui)};f=[tuple(idx[int(v)]for v in tri) for tri in ff];ec=collections.Counter(tuple(sorted((a,b))) for tri in f for a,b in zip(tri,tri[1:]+tri[:1]));bound=[e for e,c in ec.items() if c==1]
 return ui,f,bound
def plate(ids,name,bone,offset=.0038,thick=.0018,kind='rigid',record=None):
 sign=1 if bone.endswith('_l') else -1
 outward=Vector((sign,0,0))
 ds=stability[bone]
 maxerr=.0028 if bone.startswith('hand_') else .0021
 ids=ids[(ds[F[ids]].max(1)<maxerr)]
 eligible=np.unique(F[ids]);vis=np.zeros(len(V),bool)
 for i in eligible:
  pt=Vector(V[i]);hit,hn,fi,hd=tree.ray_cast(pt+outward*.040,-outward,.046)
  vis[i]=hit is not None and (hit-pt).dot(outward)<.001
 ids=component(ids[vis[F[ids]].all(1)])
 if len(ids)<8:return None
 ui=np.unique(F[ids]);pts=V[ui];yz=pts[:,1:];mean=yz.mean(0);cov=np.cov(yz.T)
 ev,vec=np.linalg.eigh(cov);basis=vec[:,::-1]
 # Align long axis to bone axis where stable, keeping projected actual geometry bounds.
 projected=(yz-mean)@basis
 rad=(np.quantile(projected,.95,axis=0)-np.quantile(projected,.05,axis=0))*.52
 mid=(np.quantile(projected,.95,axis=0)+np.quantile(projected,.05,axis=0))*.5
 center=mean+basis@mid
 if bone.startswith('hand_'):
  h=rig.data.bones[bone];d=np.array(h.tail_local-h.head_local)[1:];d/=np.linalg.norm(d);basis=np.stack([d,np.array([-d[1],d[0]])],axis=1)
  center=mean+basis@np.array([0.,0.])+d*.004
  rad=np.array([.037,.027])
 else:
  rad*=np.array([1.22,1.12])
 baseW=W[:,ind[bone]]
 # Sample true outer skin and check target surface's joint identity and deformation.
 # Smooth manufactured ellipse/superellipse silhouette replaces ragged triangle-limited shape.
 count=24 if bone.startswith('hand_') else 18
 rings=[0.0,.40,.82,.94,1.]
 def shape(a):
  c=math.cos(a);s=math.sin(a)
  if bone.startswith('hand_'):
   # Tapered elongated shield with rounded point.
   return np.array([math.copysign(abs(c)**.62,c),math.copysign(abs(s)**.62,s)*(.84-.16*c)])
  return np.array([math.copysign(abs(c)**.58,c),math.copysign(abs(s)**.58,s)])
 def ray(coord):
  y,z=coord;st=Vector((sign*.57,y,z));hit,hn,fi,hd=tree.ray_cast(st,-outward,.24)
  if hit is None:return None
  if baseW[F[fi]].mean() < (.48 if bone.startswith('hand_') else .62) or ds[F[fi]].max() > (maxerr*2.15 if bone.startswith('hand_') else maxerr*1.5):return None
  hp=np.array(hit)
  if abs(hp[0]-np.mean(pts[:,0]))>.030:return None
  return hp
 accepted=None
 for scale in [1,.91,.83,.75,.67,.59,.51,.43]:
  rr=rad*scale
  if min(rr)<.0020:break
  sample=[ray(center)]
  for ri in rings[1:]:
   for j in range(count):
    a=math.tau*j/count;sample.append(ray(center+basis@(rr*ri*shape(a))))
  if all(v is not None for v in sample):
   accepted=np.array(sample);break
 if accepted is None:return None
 n=len(accepted);vv=[];cols=[];uv=[]
 for isout in [False,True]:
  for i,p in enumerate(accepted):
   ring=0 if i==0 else ((i-1)//count+1)
   # Low crowned surface, brass rim at final ring, no arbitrary vertex jaggedness.
   crown=(1-rings[ring]**2)*.0018
   xoff=offset+(thick+crown if isout else 0)
   p=p+np.array(outward)*xoff;vv.append(tuple(p))
   c=.89+.11*math.sin(p[0]*440+p[1]*660+p[2]*730)
   color=(.144*c,.086*c,.045*c,1) if ring>=3 else(.033*c,.045*c,.061*c,1)
   cols.append(color)
   v=(p[1:]-center)@basis;uv.append(tuple(v/np.maximum(rad,.002)*.5+.5))
 f=[];mi=[]
 # Outward face orientation from projected basis determinant and side.
 outer=[]
 for i in range(count):outer.append((0,1+i,1+(i+1)%count))
 for ri in range(1,len(rings)-1):
  a=1+(ri-1)*count;b=a+count
  for i in range(count):outer.append((a+i,b+i,b+(i+1)%count,a+(i+1)%count))
 # yz plane winding must point sign X; reverse if needed.
 p0,p1,p2=[np.array(vv[i])for i in outer[0]]
 if np.cross(p1-p0,p2-p0)[0]*sign<0:outer=[x[::-1]for x in outer]
 for i,face in enumerate(outer):
  f.append(tuple(v+n for v in face));mi.append(1 if i>=count*(len(rings)-2) else 0)
 for face in outer:f.append(face[::-1]);mi.append(2)
 edge=1+(len(rings)-2)*count
 for i in range(count):
  a=edge+i;b=edge+(i+1)%count;f.append((a,b,b+n,a+n));mi.append(1)
 return make(name,vv,f,[gun,rim,dark],mi,bone=bone,kind=kind,uv=np.array(uv),colors=cols,record={'source_triangles':len(ids),'smooth_fitted_cap':True,'fit_scale':float(scale),'fit_projected_radii_m':rr.tolist(),**(record or {})})
# Measure rigid-vs-skinned error for each candidate phalanx in actual joint flex.
# Determine same flex motions as audit script, using only source armature and no geometry changes.
pb=rig.pose.bones
from mathutils import Quaternion
def upd():bpy.context.view_layer.update()
def clear():
 for b in pb:b.matrix_basis=Matrix.Identity(4)
 upd()
def fingers(s,values):
 sg=1 if s=='l' else -1
 for d in ['index','middle','ring','pinky','thumb']:
  for j,deg in enumerate(values,1):
   bn=f'{d}_{j:02}_{s}';b=pb[bn];dr=(b.tail-b.head).normalized();inward=Vector((-sg,0,0));p=(inward-dr*dr.dot(inward)).normalized();axis=dr.cross(p).normalized();local=(b.matrix.to_quaternion().inverted()@axis).normalized()
   b.rotation_mode='QUATERNION';b.rotation_quaternion=Quaternion(local,math.radians(deg*(.55 if d=='thumb' else 1)));upd()
bone_names=[n for n in names if rig.data.bones.get(n)]
vb=np.c_[V,np.ones(len(V))]
stability={n:np.zeros(len(V))for n in names if n.startswith(('thumb_','index_','middle_','ring_','pinky_','hand_'))}
for grip in [(15,20,12),(30,38,22)]:
 clear()
 for s in ['l','r']:fingers(s,grip)
 M=np.zeros((len(names),4,4))
 for n in bone_names:M[ind[n]]=np.array(pb[n].matrix@rig.data.bones[n].matrix_local.inverted())
 skinpos=np.einsum('vxy,vy->vx',np.einsum('vb,bxy->vxy',W,M),vb)[:,:3]
 for n in stability:
  ri=(vb@M[ind[n]].T)[:,:3];stability[n]=np.maximum(stability[n],np.linalg.norm(ri-skinpos,axis=1))
clear()
covered=[]
for s in ['l','r']:
 S=s.upper();sign=1 if s=='l' else -1
 hand=rig.data.bones['hand_'+s];arm=rig.data.bones['lowerarm_'+s];wrist=np.array(hand.head_local);ad=np.array((arm.tail_local-arm.head_local).normalized())
 ids=[ind[n] for n in names if n=='hand_'+s or any(n.startswith(d+'_') and n.endswith('_'+s) for d in ['thumb','index','middle','ring','pinky'])]
 handw=W[:,ids].sum(1);dist=(V-wrist)@ad;mask=(handw>.015)|( (dist>-.037)&(dist<.00)&(np.linalg.norm(V-wrist,axis=1)<.073)&(V[:,0]*sign>.32))
 face_ids=np.where(mask[F].all(1))[0];face_ids=component(face_ids);ui,ff,bound=patch_geometry(face_ids)
 glove=make('Glove_'+S,V[ui]+N[ui]*.0022,ff,[leather],weights=W[ui],kind='flexible_source_skin',record={'exact_source_face_ids':[int(i)for i in face_ids]});covered+=face_ids.tolist()
 # Main dorsal hand shield: smooth source topology selection, not a box/hull.
 w=W[:,ind['hand_'+s]];hdir=np.array((hand.tail_local-hand.head_local).normalized());t=(V-wrist)@hdir
 # Require strong hand weighting and outward normal, leaving knuckles and thumb web free.
 face_ids=np.where((w[F].mean(1)>.76)&(fn[:,0]*sign>.44)&(t[F].mean(1)>.011)&(t[F].mean(1)<.070))[0]
 plate(face_ids,'DorsalShield_'+S,'hand_'+s,.0060,.0024,record={'clearance_target_m':.0052,'dorsal':True})
 # Finger plates on actual scan source controlled by dominant bone region. Small and discrete,
 # thumb has narrower range; if a distal source segment insufficient, leave leather glove intact.
 for d in ['thumb','index','middle','ring','pinky']:
  for j in range(1,4):
   bn=f'{d}_{j:02}_{s}';w=W[:,ind[bn]]
   pts=np.where(w>.64)[0]
   if len(pts)<10:continue
   b=rig.data.bones[bn];ax=np.array((b.tail_local-b.head_local).normalized());t=(V-np.array(b.head_local))@ax
   tmin,tmax=np.quantile(t[pts],[.13,.87])
   # Must be firmly driven by the corresponding bone, dorsal only.
   wm=w[F].mean(1);tm=t[F].mean(1)
   face_ids=np.where((wm>.80)&(fn[:,0]*sign>.38)&(tm>tmin)&(tm<tmax))[0]
   if len(face_ids)<8:face_ids=np.where((wm>.70)&(fn[:,0]*sign>.3)&(tm>tmin)&(tm<tmax))[0]
   ob=plate(face_ids,f'{d.title()}_{j:02}_{S}',bn,.0064 if d in ['middle','ring'] else .0056,.00145,record={'dorsal':True,'articulation_gap':True,'finger':d,'segment':j})
   if ob is None:print('SKIPPED',bn,'insufficient fit',flush=True)
 # Banded forearm cuff radial shell: exact underlying scan fitted circumference, stays 3.4cm proximal of wrist.
 center=hand.head_local.copy();axis=(arm.tail_local-arm.head_local).normalized();out=Vector((sign,0,0));out=(out-axis*axis.dot(out)).normalized();side=axis.cross(out).normalized()
 rings=[(-.034,.0045),(-.031,.0068),(-.026,.005),(-.017,.0055),(-.010,.0075),(-.008,.005)]
 v=[];f=[];mi=[];uv=[];colors=[]
 for k,(h,offset) in enumerate(rings):
  c=center+axis*h
  for i in range(32):
   a=math.tau*i/32;rad=out*math.cos(a)+side*math.sin(a)
   p,n,idx,dd=tree.ray_cast(c+rad*.12,-rad,.18)
   if p is None or (p-c).length>.08:raise RuntimeError('Cuff ray missed body')
   v.append(tuple(p+rad*offset));uv.append((i/32,k/(len(rings)-1)))
   bronze=k in [0,1,4,5];ph=.86+.14*math.sin(i*2.5+.75*k)
   colors.append((.138*ph,.083*ph,.044*ph,1)if bronze else(.037*ph,.050*ph,.068*ph,1))
 for k in range(len(rings)-1):
  for i in range(32): f.append((k*32+i,k*32+(i+1)%32,(k+1)*32+(i+1)%32,(k+1)*32+i));mi.append(1 if k in [0,4]else 0)
 # interior thickness shell 1.6mm and cap border.
 n=len(v);inner=[]
 for k,(h,offset) in enumerate(rings):
  for i in range(32):
   a=math.tau*i/32;rad=out*math.cos(a)+side*math.sin(a);inner.append(tuple(Vector(v[k*32+i])-rad*.0016))
 ff=[tuple(i+n for i in tri[::-1])for tri in f];outer=list(f)
 cap=[]
 for k in [0,len(rings)-1]:
  for i in range(32):
   a=k*32+i;b=k*32+(i+1)%32;cap.append((a,b,b+n,a+n))
 make('WristCuff_'+S,v+inner,outer+ff+cap,[gun,rim,dark],mi+[2]*len(ff)+[1]*len(cap),bone='lowerarm_'+s,uv=np.asarray(uv+uv),colors=colors+colors,record={'axial_offset_range_m':[-.034,-.008],'clearance_target_m':.0045})
# Export only gauntlet nodes and same shared rig.
bpy.ops.object.select_all(action='DESELECT')
for o in [rig,*modules]:o.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.context.view_layer.update()
bpy.ops.export_scene.gltf(filepath=str(root/'marshal-v8-gauntlets-v7.glb'),export_format='GLB',use_selection=True,export_yup=True,export_animations=False)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'marshal-v8-gauntlets-v7.blend'))
(root/'manifest-v7.json').write_text(json.dumps({'prefix':prefix,'source':'V7 assembly marshal-clothed-v1.blend; exact approved B2 body and 53 bones','modules':meta,'covered_source_triangle_ids':covered,'material_packing':'packed generated 256px tangent-normal maps, float vertex color, scalar PBR metalness and roughness','shared_rig_name':rig.name},indent=2))
print('MODULES',len(modules),[(o.name,len(o.data.vertices))for o in modules],flush=True)
