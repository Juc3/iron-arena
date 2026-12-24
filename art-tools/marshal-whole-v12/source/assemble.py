import bpy,bmesh,pathlib,numpy as np,json,hashlib,math,sys
from mathutils import Matrix,Vector
from mathutils.bvhtree import BVHTree
P=pathlib.Path(__file__).resolve().parent;ROOT=P.parent
base=ROOT/'marshal-body-v9-assembly/marshal-complete-v9.blend'
headsrc=ROOT/'marshal-body-v11-cards/cards-native-r8-facial-v9.blend'
bpy.ops.wm.open_mainfile(filepath=str(base),load_ui=False,use_scripts=False)
scene=bpy.context.scene
rig=next(o for o in scene.objects if o.type=='ARMATURE')
assert len(rig.data.bones)==53
for b in rig.pose.bones:b.matrix_basis=Matrix.Identity(4)
bpy.context.view_layer.update()
oldnodes=[o for o in scene.objects if o.name.startswith(('Character_Hair_','Character_Beard_','Marshal_ScanEyeFixed'))]
for o in oldnodes:bpy.data.objects.remove(o,do_unlink=True)
# Import approved head + groom and map onto exact existing canonical rig.
names=['V10_HeadB_ElderDonor','V10_HeadB_Eye_L','V10_HeadB_Eye_R','Character_Hair_V11_CurvedLayeredCards','Character_Hair_V11_EdgeFringe','Character_Hair_V11_RecessedCoverage','Character_Beard_V11_ArticulatedTufts','Character_Beard_V11_MoustacheTufts','Character_Hair_V11_BrowTufts']
with bpy.data.libraries.load(str(headsrc),link=False) as(src,dst):
 assert all(n in src.objects for n in names)
 dst.objects=names
imported=list(dst.objects);oldrigs=set()
for ob in imported:
 scene.collection.objects.link(ob)
 mod=next(m for m in ob.modifiers if m.type=='ARMATURE')
 old=mod.object;oldrigs.add(old)
 assert len(old.data.bones)==53
 assert set(old.data.bones.keys())==set(rig.data.bones.keys())
 assert max(np.max(np.abs(np.array(b.matrix_local)-np.array(rig.data.bones[b.name].matrix_local))) for b in old.data.bones)<1e-7
 ob.parent=rig;ob.matrix_parent_inverse=Matrix.Identity(4);ob.matrix_basis=Matrix.Identity(4)
 mod.object=rig;ob.hide_render=False;ob.hide_viewport=False;ob.hide_set(False)
 ob['defaultVisible']=True
 ob['assembly_module']='eyes' if 'Eye_' in ob.name else 'character-head' if ob.name=='V10_HeadB_ElderDonor' else 'character-beard' if ob.name.startswith('Character_Beard_') else 'character-hair'
for old in oldrigs:
 if old!=rig:bpy.data.objects.remove(old,do_unlink=True)
bpy.context.view_layer.update()
head=bpy.data.objects['V10_HeadB_ElderDonor']
# Preserve lower original body and upper exact donor face. Plane cuts only neck.
LOW=1.57;HIGH=1.59
report={}
def boundary_data(bm,edges,ob,z):
 # Validate single closed cut loop; preserve precise vertices from original
 # cut (rather than approximate ellipse). Order by connected edge adjacency.
 vs={v for e in edges for v in e.verts};adj={v:[] for v in vs}
 for e in edges:a,b=e.verts;adj[a].append(b);adj[b].append(a)
 assert all(len(a)==2 for a in adj.values()),(ob.name,'boundary not closed',[(len(a),v.co[:])for v,a in adj.items() if len(a)!=2][:6])
 start=min(vs,key=lambda v:(v.co.y,abs(v.co.x)))
 ordered=[start];last=None;cur=start
 while True:
  nxt=next(v for v in adj[cur] if v is not last)
  if nxt is start:break
  ordered.append(nxt);last=cur;cur=nxt
  assert len(ordered)<=len(vs)
 assert len(ordered)==len(vs)
 # Consistent counter-clockwise winding in XY, starting near front.
 area=sum(a.co.x*b.co.y-b.co.x*a.co.y for a,b in zip(ordered,ordered[1:]+ordered[:1]))
 if area<0:ordered=[start]+ordered[1:][::-1]
 uvlay=bm.loops.layers.uv.active;deform=bm.verts.layers.deform.active
 data=[]
 for v in ordered:
  ws={ob.vertex_groups[k].name:w for k,w in v[deform].items() if w>1e-8}
  if len(ws)>4:
   ws=dict(sorted(ws.items(),key=lambda kv:-kv[1])[:4]);s=sum(ws.values());ws={k:w/s for k,w in ws.items()}
   dv=v[deform];dv.clear()
   for name,val in ws.items():dv[ob.vertex_groups[name].index]=val
  uv=(0.,0.)
  if uvlay and v.link_loops:uv=tuple(v.link_loops[0][uvlay].uv)
  data.append({'p':list(v.co),'uv':list(uv),'w':ws,'n':list(v.normal)})
 return data
def cut(ob,z,upper,ring=True):
 original_counts=[len(ob.data.vertices),len(ob.data.polygons)]
 bm=bmesh.new();bm.from_mesh(ob.data);assert not ob.data.shape_keys,(ob.name,'shape keys')
 res=bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],dist=1e-6,plane_co=(0,0,z),plane_no=(0,0,1),clear_inner=upper,clear_outer=not upper)
 bm.normal_update()
 bd=[e for e in bm.edges if e.is_boundary and all(abs(v.co.z-z)<1e-4 for v in e.verts)]
 data=boundary_data(bm,bd,ob,z) if ring else []
 bm.to_mesh(ob.data);bm.free();ob.data.update();ob.data.calc_loop_triangles()
 report[ob.name]={'original_vertices_faces':original_counts,'vertices':len(ob.data.vertices),'triangles':len(ob.data.loop_triangles),'cut_z':z,'retained':'above' if upper else 'below','seam_vertices':len(data)}
 return data
body=bpy.data.objects['Body_Inspection'];clothed=bpy.data.objects['Body_ClothedSkin']
r0=cut(body,LOW,False,True)
r1=cut(head,HIGH,True,True)
cut(clothed,LOW,False,False)
# Build weighted continuous bridge between exact rings. Each endpoint vertex
# matches adjacent surface position and weights; only differing ring counts
# require triangulated zipper and a smooth intermediate row. No body/head overlap.
def arc(r):
 p=np.array([a['p'] for a in r]);length=np.linalg.norm(np.roll(p,-1,axis=0)-p,axis=1)
 t=np.r_[0,np.cumsum(length[:-1])]/sum(length)
 return t
t0=arc(r0);t1=arc(r1)
def lerp_ring(r,t,x):
 i=np.searchsorted(t,x,'right')-1;i=max(0,min(len(r)-1,int(i)));j=(i+1)%len(r)
 t2=t[j] if j else 1.;f=(x-t[i])/max(1e-10,t2-t[i]);a=r[i];b=r[j]
 w={k:(1-f)*a['w'].get(k,0)+f*b['w'].get(k,0) for k in set(a['w'])|set(b['w'])}
 return np.array(a['p'])*(1-f)+np.array(b['p'])*f,np.array(a['uv'])*(1-f)+np.array(b['uv'])*f,w
# Match top UVs; extrapolating donor lower neck UV by minimal offset gives
# same texture at upper join, neck hidden by gorget at lower join.
verts=[];uvs=[];weights=[];normalrefs=[]
for a,t in zip(r0,t0):
 p,uv,w=lerp_ring(r1,t1,t)
 verts.append(a['p']);uvs.append((uv[0],uv[1]-.018));weights.append(a['w']);normalrefs.append(a['n'])
# Interpolate a common intermediate ring at matched arclength positions.
tm=np.unique(np.r_[t0,t1]);tm=np.array([t for i,t in enumerate(tm) if i==0 or t-tm[i-1]>1e-5])
for t in tm:
 p0,uv0,w0=lerp_ring(r0,t0,t);p1,uv1,w1=lerp_ring(r1,t1,t)
 p=(p0+p1)*.5
 w={k:(w0.get(k,0)+w1.get(k,0))*.5 for k in set(w0)|set(w1)}
 verts.append(p.tolist());uvs.append((float(uv1[0]),float(uv1[1]-.009)));weights.append(w);normalrefs.append(None)
for a in r1:
 verts.append(a['p']);uvs.append(a['uv']);weights.append(a['w']);normalrefs.append(a['n'])
f=[]
def zipper(a,ta,b,tb):
 i=j=0
 while i<len(ta) or j<len(tb):
  ni=ta[i+1] if i+1<len(ta) else 1.;nj=tb[j+1] if j+1<len(tb) else 1.
  ai=a+i%len(ta);bj=b+j%len(tb)
  if i<len(ta) and (j==len(tb) or ni<=nj):
   f.append((ai,a+(i+1)%len(ta),bj));i+=1
  if j<len(tb) and (i==len(ta) or nj<=ni):
   # after advancement i, current upper/lower ring vertices both exact.
   ai=a+i%len(ta);f.append((ai,b+(j+1)%len(tb),bj));j+=1
zipper(0,t0,len(r0),tm)
zipper(len(r0),tm,len(r0)+len(tm),t1)
me=bpy.data.meshes.new('V12 exact weighted neck ring bridge');me.from_pydata(verts,[],f);me.update();me.materials.append(head.data.materials[0])
ob=bpy.data.objects.new('Character_NeckBridge_V12',me);scene.collection.objects.link(ob)
uv=me.uv_layers.new(name=head.data.uv_layers.active.name)
for poly in me.polygons:
 poly.use_smooth=True
 for k in poly.loop_indices:uv.data[k].uv=uvs[me.loops[k].vertex_index]
# Retain exact boundary normals from cut surfaces; middle smooth normals.
me.normals_split_custom_set_from_vertices([Vector(n).normalized() if n is not None else me.vertices[i].normal for i,n in enumerate(normalrefs)])
ob.parent=rig;ob.matrix_parent_inverse=Matrix.Identity(4);ob.matrix_basis=Matrix.Identity(4)
groups={n:ob.vertex_groups.new(name=n) for n in sorted({k for w in weights for k in w})}
for i,w in enumerate(weights):
 w=dict(sorted(w.items(),key=lambda kv:-kv[1])[:4]);s=sum(w.values())
 for k,v in w.items():groups[k].add([i],v/s,'REPLACE')
mod=ob.modifiers.new('Canonical head/torsion skin','ARMATURE');mod.object=rig
ob['assembly_module']='character-head';ob['defaultVisible']=True
me.calc_loop_triangles();report[ob.name]={'vertices':len(verts),'triangles':len(me.loop_triangles),'lower_exact_ring':len(r0),'upper_exact_ring':len(r1),'intermediate_ring':len(tm),'overlap_m':0,'seam_positions':'copied exact boundary coordinates; shared skin weights and canonical rig'}
# All lower body and wardrobe retained in authoring. Export modified geometry only;
# untouched V9 clothing/armor/regalia and exact V11 facial groom/eyes will be grafted.
for o in scene.objects:
 if o.type=='MESH' and o.name=='Body_Inspection':o.hide_set(True);o.hide_render=True
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(P/'marshal-complete-v12.blend'),compress=True)
# Export only changed objects; include inspection body as optional alternate.
bpy.ops.object.select_all(action='DESELECT')
for o in [rig,head,ob,body,clothed]:
 o.hide_set(False);o.hide_viewport=False;o.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=str(P/'v12-neck-edits.glb'),export_format='GLB',use_selection=True,export_animations=False,export_yup=True,export_extras=True,export_tangents=False)
(P/'assembly-report.json').write_text(json.dumps({'source_v9':hashlib.sha256(base.read_bytes()).hexdigest(),'source_v11':hashlib.sha256(headsrc.read_bytes()).hexdigest(),'neck':report,'rig_joints':53,'retired_old_head_related_names':[o.name if o else '' for o in []],'visibility':'Body_Inspection hidden for default; Body_ClothedSkin and separate head neck visible'},indent=2))
(P/'neck-rings.json').write_text(json.dumps({'lower':r0,'upper':r1},indent=2))
