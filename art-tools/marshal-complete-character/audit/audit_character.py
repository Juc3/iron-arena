"""Independent read-only GLB audit in Blender. Usage blender -b -t 4 -noaudio --python audit_candidate.py -- INPUT.glb OUTDIR [--render]"""
import bpy,sys,pathlib,json,math,collections,hashlib
from mathutils import Vector,Quaternion,Matrix
from mathutils.bvhtree import BVHTree
from statistics import median
args=sys.argv[sys.argv.index('--')+1:]
asset=pathlib.Path(args[0]).resolve();out=pathlib.Path(args[1]).resolve();out.mkdir(parents=True,exist_ok=True);render='--render' in args
bpy.ops.wm.read_factory_settings(use_empty=True)
if asset.suffix=='.blend':
 bpy.ops.wm.open_mainfile(filepath=str(asset),use_scripts=False)
 for o in bpy.context.scene.objects:
  if 'continuousanatomy' in o.name.lower() or o.name.lower().startswith(('body_inspection','body_clothedskin')):o.hide_render=False;o.hide_set(False)
else:bpy.ops.import_scene.gltf(filepath=str(asset))
rigs=[o for o in bpy.context.scene.objects if o.type=='ARMATURE']
assert len(rigs)==1, f'expected exactly one rig, found {len(rigs)}'
rig=rigs[0];pb=rig.pose.bones
shapes={b.custom_shape for b in pb if b.custom_shape}
meshes=[o for o in bpy.context.scene.objects if o.type=='MESH' and not o.hide_render and o not in shapes and ('plane' not in o.name.lower())]
for o in shapes:o.hide_render=True
assert meshes
# Exclude silent bind/rest culling and record actual mesh weights. Most detailed active mesh is the body source.
def has_skin(o):return any(m.type=='ARMATURE' and m.object==rig for m in o.modifiers)
deformed=[m for m in meshes if has_skin(m)];assert deformed
body=next((m for m in deformed if m.name.lower().startswith('body_inspection') or 'continuousanatomy' in m.name.lower()),max(deformed,key=lambda o:len(o.data.vertices)))
if '--body-only' in args:meshes=[body]+[o for o in meshes if 'eyefixed' in o.name.lower() or 'eye_' in o.name.lower()]
if '--head-only' in args:meshes=[o for o in meshes if o==body or any(t in o.name.lower() for t in ('body_clothedskin','eye','hair','beard','brow','moustache','gorget','shoulders','mantle','cloak'))]
print('BODY',body.name,'ALL',[(o.name,len(o.data.vertices),has_skin(o)) for o in meshes],flush=True)
def update():bpy.context.view_layer.update()
update(); invrig=rig.matrix_world.inverted()
def position(m):return [m.matrix_world@v.co for v in m.data.vertices]
body_base=position(body)
base_min=min(v.z for v in body_base);base_max=max(v.z for v in body_base);height=base_max-base_min
center=Vector((0,0,(base_min+base_max)/2))
def bn(name):return pb.get(name)
def xyz(v):return [round(float(x),7) for x in v]
def wh(b):return rig.matrix_world@b.head
def wt(b):return rig.matrix_world@b.tail
def clear():
 for b in pb:
  b.matrix_basis=Matrix.Identity(4)
 update()
def align(name,worlddir):
 b=bn(name)
 if b is None:return
 want=(rig.matrix_world.inverted().to_3x3()@Vector(worlddir)).normalized()
 have=(b.tail-b.head).normalized()
 q=have.rotation_difference(want)
 m=b.matrix.copy();r=q.to_matrix().to_4x4()
 b.matrix=Matrix.Translation(b.head)@r@Matrix.Translation(-b.head)@m
 update()
def angle(a,b):return math.degrees((wt(pb[a])-wh(pb[a])).angle(wt(pb[b])-wh(pb[b])))
def vec(b):return (wt(pb[b])-wh(pb[b])).normalized()
def perpendicular(direction,preferred):
 d=Vector(direction).normalized();p=Vector(preferred)-d*d.dot(Vector(preferred))
 return p.normalized()
# Determine forward direction from feet; x lateral, z up expected.
footdir=sum((wt(bn(n))-wh(bn(n)) for n in ('foot_l','foot_r') if bn(n)),Vector())
front_sign=1 if footdir.y>0 else -1
forward=Vector((0,front_sign,0))
print('FORWARD',front_sign,flush=True)
def arm(side,outward=13,forward_deg=0,flex=12):
 s=1 if wh(pb[f'upperarm_{side}']).x>0 else -1
 out=math.radians(outward);f=math.radians(forward_deg)
 upper=Vector((s*math.sin(out),front_sign*math.cos(out)*math.sin(f),-math.cos(out)*math.cos(f)))
 align(f'upperarm_{side}',upper)
 d=vec(f'upperarm_{side}');p=perpendicular(d,forward)
 # Real angle measured between upperarm and forearm in world.
 a=math.radians(flex);lower=math.cos(a)*d+math.sin(a)*p
 align(f'lowerarm_{side}',lower)
 # Hands aligned to natural forearm continuation; twist remains inherited via shortest rotation.
 align(f'hand_{side}',lower)
def leg(side,forward_deg=0,flex=4,out=0):
 s=1 if wh(pb[f'thigh_{side}']).x>0 else -1
 f=math.radians(forward_deg);sideang=math.radians(out)
 upper=Vector((s*math.sin(sideang),front_sign*math.cos(sideang)*math.sin(f),-math.cos(sideang)*math.cos(f)))
 align(f'thigh_{side}',upper)
 d=vec(f'thigh_{side}');p=perpendicular(d,-forward)
 a=math.radians(flex);lower=math.cos(a)*d+math.sin(a)*p
 align(f'calf_{side}',lower)
 # User anatomy poses only: orient foot gently down/forward like rest foot.
 align(f'foot_{side}',(0,front_sign*.82,-.57))
def ground():
 ev=body.evaluated_get(bpy.context.evaluated_depsgraph_get());floor=min((ev.matrix_world@v.co).z for v in ev.data.vertices)
 # Move whole rig to floor; doesn't alter internal skinning/pose. Root may parent meshes.
 delta=base_min-floor
 if abs(delta)>1e-6: rig.location.z+=delta;update()
def reset():
 rig.location=original_loc.copy();clear()
original_loc=rig.location.copy()
# Identity baseline first; posed limb targets always based on anatomical world vectors.
poses={
 'bind':None, 'relaxed':('relaxed',),
 'left_raise':('arm','l',50,25,25),'right_raise':('arm','r',50,25,25),
 'left_flex_60':('arm','l',25,25,60),'left_flex_90':('arm','l',25,25,90),'left_flex_120':('arm','l',35,25,120),
 'right_flex_90':('arm','r',25,25,90),
 'knee_45':('leg','l',30,45,4),'knee_90':('leg','l',55,90,4),'knee_115':('leg','l',65,115,4),
 'crouch':('crouch',),'stride':('stride',)
}
def apply(k):
 reset(); p=poses[k]
 if p is None:return
 for s in ['l','r']:arm(s)
 if p[0]=='arm':arm(*p[1:])
 elif p[0]=='leg':leg(*p[1:])
 elif p[0]=='crouch':
  for s in ['l','r']:leg(s,55,95,12);arm(s,25,33,45)
 elif p[0]=='stride':
  leg('l',31,17,2);leg('r',-18,35,2);arm('r',15,18,35);arm('l',15,-18,17)
 ground()
# Body and garment visibility, separating intentional internal contact from visible skin exposure.
# Assembly exports full inspection body and masked body; only masked body is visible in clothed viewer.
# Exact rest coordinate regions are diagnostic; use builder coverage declarations to interpret.
from itertools import combinations
import numpy as np
selected=['bind','viewer_raise','viewer_elbow','authored_guard','viewer_crouch','viewer_stride','left_flex_90','crouch']
if '--all' in args:selected=list(poses)+['viewer_raise','viewer_elbow','authored_guard','viewer_crouch','viewer_stride']
if '--bind-only' in args:selected=['bind']
if '--pose-only' in args:selected=[args[args.index('--pose-only')+1]]
if '--poses' in args:selected=args[args.index('--poses')+1].split(',')
if '--grip' in args:selected+=['light_grip','deep_grip']


def aim_chain(a,b,target):
 z=pb[a];cur=wh(pb[b])-wh(z);want=Vector(target).normalized()
 inv=rig.matrix_world.inverted().to_3x3();have=(inv@cur).normalized();want=(inv@want).normalized()
 q=have.rotation_difference(want);m=z.matrix.copy();z.matrix=Matrix.Translation(z.head)@q.to_matrix().to_4x4()@Matrix.Translation(-z.head)@m;update()
def chain_dir(a,b):return (wh(pb[b])-wh(pb[a])).normalized()
def cv(v):x,y,z=v;return Vector((x,-z,y))
def var_arm(s,t,ang):
 a,b,c='upperarm_'+s,'lowerarm_'+s,'hand_'+s;t=cv(t).normalized();aim_chain(a,b,t);p=perpendicular(t,Vector((0,-1,0)));q=math.radians(ang);aim_chain(b,c,t*math.cos(q)+p*math.sin(q))
def var_leg(s,t,ang,foot):
 a,b,c,d='thigh_'+s,'calf_'+s,'foot_'+s,'ball_'+s;t=cv(t).normalized();aim_chain(a,b,t);p=perpendicular(t,Vector((0,1,0)));q=math.radians(ang);aim_chain(b,c,t*math.cos(q)+p*math.sin(q));aim_chain(c,d,foot)
base_apply=apply
def apply(k):
 if k in poses:return base_apply(k)
 reset();feet={s:chain_dir('foot_'+s,'ball_'+s) for s in ['l','r']}
 if k=='viewer_raise':var_arm('r',(-.92,-.34,.12),25)
 elif k=='viewer_elbow':var_arm('r',(-.38,-.90,.13),65)
 elif k=='viewer_crouch':
  var_leg('l',(.13,-.85,.47),56,feet['l']);var_leg('r',(-.13,-.85,.47),56,feet['r']);aim_chain('spine_01','spine_02',cv((0,.96,.24)));var_arm('l',(.35,-.89,.30),47);var_arm('r',(-.35,-.89,.30),47)
 elif k=='viewer_stride':
  var_leg('l',(.04,-.94,.36),22,feet['l']);var_leg('r',(-.04,-.96,-.28),22,feet['r']);var_arm('l',(.28,-.94,-.18),34);var_arm('r',(-.28,-.93,.25),40)
 elif k in ('light_grip','deep_grip'):
  for s in ['l','r']:arm(s,25,25,45)
  vals=(15,20,12) if k=='light_grip' else (30,38,22)
  for s in ['l','r']:
   sg=1 if s=='l' else -1
   for d in ['index','middle','ring','pinky','thumb']:
    for j,deg in enumerate(vals,1):
     n=f'{d}_{j:02}_{s}';b=pb[n];dr=vec(n);axis=dr.cross(perpendicular(dr,Vector((-sg,0,0)))).normalized();loc=(b.matrix.to_quaternion().inverted()@axis).normalized();b.rotation_mode='QUATERNION';b.rotation_quaternion=Quaternion(loc,math.radians(deg*(.55 if d=='thumb' else 1)));update()
 elif k=='authored_guard':
  for n,axis,deg in [('upperarm_l',(0,1,0),-12),('upperarm_r',(0,1,0),12),('lowerarm_l',(1,0,0),-65),('lowerarm_r',(1,0,0),-45),('spine_02',(0,0,1),8)]:
   b=pb[n];loc=b.bone.matrix_local.to_quaternion().inverted()@Vector(axis);b.rotation_mode='QUATERNION';b.rotation_quaternion=Quaternion(loc,math.radians(deg));update()
 else:raise ValueError(k)
 ground()

def skin_stats(o):
 ws=[];dominant=collections.Counter();single=0;influences=[]
 for v in o.data.vertices:
  wg=sorted([(o.vertex_groups[g.group].name,g.weight) for g in v.groups if g.weight>1e-8],key=lambda z:z[1],reverse=True);ws.append(sum(w for _,w in wg));influences.append(len(wg));single+=int(len(wg)==1 and abs(wg[0][1]-1)<1e-5)
  if wg:dominant[wg[0][0]]+=1
 return dict(vertices=len(o.data.vertices),triangles=len(o.data.loop_triangles),skin=has_skin(o),materials=[m.name for m in o.data.materials if m],shape_keys={k.name:float(k.value) for k in o.data.shape_keys.key_blocks if k.name!='Basis'} if o.data.shape_keys else {},parent_type=o.parent_type,parent_bone=o.parent_bone if o.parent_type=='BONE' else '',unweighted=sum(v<1e-7 for v in ws) if has_skin(o) else None,max_weight_sum_error=max(abs(v-1) for v in ws) if has_skin(o) and ws else None,max_influences=max(influences),single_joint_weight_1_vertices=single,dominant_joints=dict(dominant))
def tri_region(t):
 c=sum((body_base[i] for i in t),Vector())/3
 x,y,z=c
 if z>1.57:return 'head_neck_high'
 if abs(x)>.28 and z<1.02 and z>.70:return 'hands_possible'
 if z<.25:return 'foot_ankle'
 if z<.79:return 'leg'
 if z<1.04:return 'pelvis_or_upper_thigh'
 if abs(x)>.19 and z<1.48:return 'arm_side'
 return 'torso_or_shoulder'
for o in meshes:o.data.calc_loop_triangles()
info={o.name:skin_stats(o) for o in meshes}
rest_faces=[tuple(t.vertices) for t in body.data.loop_triangles]
# Exact welded-source adjacency excluding UV-seam duplicate vertices for body self contact.
wm={};wl=[wm.setdefault(tuple(round(float(x),6) for x in v),len(wm)) for v in body_base]
body_tri_ids=[set(wl[i] for i in t) for t in rest_faces]
body_self_bind=None
rest_regions=[tri_region(t) for t in rest_faces]
masked=next((o for o in meshes if o.name.lower().startswith('body_clothedskin') or o.name.lower().startswith('garment_visibleskin')),None)
visbody=masked if masked is not None else body
if masked is not None and masked!=body:
 masked_rest=[masked.matrix_world@v.co for v in masked.data.vertices]
 masked_faces=[tuple(t.vertices) for t in masked.data.loop_triangles]
 def vis_tri_region(t):
  c=sum((masked_rest[i] for i in t),Vector())/3
  x,y,z=c
  if z>1.57:return 'head_neck_high'
  if abs(x)>.28 and z<1.02 and z>.70:return 'hands_possible'
  if z<.25:return 'foot_ankle'
  if z<.79:return 'leg'
  if z<1.04:return 'pelvis_or_upper_thigh'
  if abs(x)>.19 and z<1.48:return 'arm_side'
  return 'torso_or_shoulder'
 vis_regions=[vis_tri_region(t) for t in masked_faces]
 vis_rest=masked_rest;vis_faces=masked_faces
else:vis_regions=rest_regions;vis_rest=body_base;vis_faces=rest_faces
print('VISIBLE_BODY',visbody.name,'PROBE_BODY',body.name,flush=True)
# Hair alpha-aware ray approximation: skip transparent card hits by alpha image at interpolated UV.
# A nearest-texel threshold is not physically exact alpha blending; actual WebGL render remains decisive.
alpha_cache={};alpha_faces={}
for o in meshes:
 if not any(x in o.name.lower() for x in ('hair','beard','brow','moustache')) or not o.data.uv_layers.active:continue
 uv=o.data.uv_layers.active.data;fs={}
 for i,t in enumerate(o.data.loop_triangles):
  ma=o.data.materials[t.material_index] if t.material_index<len(o.data.materials) else None
  if ma is None or not ma.node_tree:continue
  if ma.name not in alpha_cache:
   im=None
   for node in ma.node_tree.nodes:
    if node.type=='BSDF_PRINCIPLED' and node.inputs.get('Alpha') and node.inputs['Alpha'].is_linked:
     link=node.inputs['Alpha'].links[0];tex=link.from_node
     if tex.type=='TEX_IMAGE':im=tex.image;break
   if im and im.size[0]>0 and im.size[1]>0:
    ar=np.asarray(im.pixels[:],np.float32).reshape(im.size[1],im.size[0],4);alpha_cache[ma.name]=ar[:,:,3].copy()
   else:alpha_cache[ma.name]=None
  arr=alpha_cache[ma.name]
  if arr is not None:fs[i]=(tuple(tuple(uv[k].uv)for k in t.loops),ma.name)
 if fs:alpha_faces[o.name]=fs
print('ALPHA_AWARE_HAIR',[(k,len(v))for k,v in alpha_faces.items()],flush=True)
def alpha_hit(n,i,point,coords,faces):
 if n not in alpha_faces or i not in alpha_faces[n] or '--opaque-hair' in args:return 1.
 uv,name=alpha_faces[n][i];arr=alpha_cache[name];a,b,c=[coords[n][vi]for vi in faces[n][i]];u=b-a;v=c-a;w=point-a;uu=u.dot(u);uvv=u.dot(v);vv=v.dot(v);wu=w.dot(u);wv=w.dot(v);den=uu*vv-uvv*uvv
 if abs(den)<1e-18:return 1.
 s=(wu*vv-wv*uvv)/den;t=(wv*uu-wu*uvv)/den
 U=(1-s-t)*uv[0][0]+s*uv[1][0]+t*uv[2][0];V=(1-s-t)*uv[0][1]+s*uv[1][1]+t*uv[2][1]
 if U<0 or U>1 or V<0 or V>1:return 0.
 return float(arr[min(arr.shape[0]-1,int(V*arr.shape[0])),min(arr.shape[1]-1,int(U*arr.shape[1]))])
report={'alpha_hair_card_faces':{k:len(v)for k,v in alpha_faces.items()},'asset':asset.name,'sha256':hashlib.sha256(asset.read_bytes()).hexdigest(),'body':body.name,'visible_body':visbody.name,'height_m':height,'bones':len(pb),'objects':info,'poses':[]}
# Rest mesh edges for deformation check; hard plates should retain length under rigid bone transforms.
rest_edges={};rest_lengths={}
for o in meshes:
 vv=np.asarray(position(o));ed=np.asarray([e.vertices[:] for e in o.data.edges],dtype=np.int32);rest_edges[o.name]=ed
 rest_lengths[o.name]=np.linalg.norm(vv[ed[:,0]]-vv[ed[:,1]],axis=1)
# Apply only explicit runtime preset morphs, never claim generalized cloth simulation.
# Optional JSON: {pose:{target_name:weight}}. Keys not listed default to exported value.
pose_morph_map={}
if '--morph-map' in args:pose_morph_map=json.loads(pathlib.Path(args[args.index('--morph-map')+1]).read_text())
base_morph_values={(o.name,k.name):float(k.value) for o in meshes if o.data.shape_keys for k in o.data.shape_keys.key_blocks if k.name!='Basis'}
for k in selected:
 for o in meshes:
  if not o.data.shape_keys:continue
  for key in o.data.shape_keys.key_blocks:
   if key.name=='Basis':continue
   key.value=pose_morph_map.get(k,{}).get(key.name,base_morph_values[(o.name,key.name)])
 apply(k)
 activated_morphs={o.name:dict((key.name,float(key.value))for key in o.data.shape_keys.key_blocks if key.name!='Basis' and abs(key.value)>1e-8) for o in meshes if o.data.shape_keys and any(abs(key.value)>1e-8 for key in o.data.shape_keys.key_blocks if key.name!='Basis')}
 dg=bpy.context.evaluated_depsgraph_get()
 trees={};coords={};faces={};positions={}
 for o in meshes:
  ev=o.evaluated_get(dg);m=ev.data;m.calc_loop_triangles();v=[ev.matrix_world @ p.co for p in m.vertices];f=[tuple(t.vertices) for t in m.loop_triangles]
  coords[o.name]=v;faces[o.name]=f;trees[o.name]=BVHTree.FromPolygons(v,f,all_triangles=True,epsilon=0)
  positions[o.name]=dict(min=[float(min(p[i] for p in v)) for i in range(3)],max=[float(max(p[i] for p in v)) for i in range(3)])
 ratios={}
 for n,v in coords.items():
  ed=rest_edges[n];vv=np.asarray(v);l0=rest_lengths[n];l1=np.linalg.norm(vv[ed[:,0]]-vv[ed[:,1]],axis=1);valid=l0>.0001;rr=l1[valid]/l0[valid]
  ratios[n]=dict(finite=bool(np.isfinite(vv).all()),edge_ratio_min_p01_p99_max=[float(x) for x in np.quantile(rr,[0,.01,.99,1])] if len(rr) else [],max_abs_edge_length_change_m=float(np.max(np.abs(l1-l0))) if len(l0) else 0)
 bt=trees[body.name];bodyvp=coords[body.name]
 body_self=set((a,b) for a,b in bt.overlap(bt) if a<b and body_tri_ids[a].isdisjoint(body_tri_ids[b]))
 if body_self_bind is None:body_self_bind=body_self
 def selfregions(ps):return dict(collections.Counter('/'.join(sorted((rest_regions[i],rest_regions[j]))) for i,j in ps))
 body_self_report={'pairs':len(body_self),'regions':selfregions(body_self),'new_pairs_vs_first':len(body_self-body_self_bind),'new_regions':selfregions(body_self-body_self_bind)}
 layer_results={};crossings={};intersection_faces={}
 for o in meshes:
  if o==body or o==masked:continue
  n=o.name;t=trees[n]
  pairs=bt.overlap(t);intersection_faces[n]=set(i for i,j in (trees[visbody.name].overlap(t) if visbody!=body else pairs));region=collections.Counter(rest_regions[i] for i,j in pairs if i<len(rest_regions))
  dist=[];signed=[]
  for p in coords[n]:
   near,nor,index,d=bt.find_nearest(p)
   if near is not None:
    dist.append(d);signed.append((p-near).dot(nor))
  # Closest-point normal sign is only a local indicator (not robust global winding for concavities).
  crossings[n]={'body_cross_pairs':len(pairs),'body_face_regions':dict(region),'vertex_count':len(coords[n]),'signed_distance_p01_p50_p99_m':[float(np.quantile(signed,q)) for q in [.01,.5,.99]],'signed_body_inside_gt2mm':sum(v<-.002 for v in signed),'signed_body_inside_gt10mm':sum(v<-.01 for v in signed)}
  # Pairs that are visible from the outside are separate from buried source contacts.
  layer_results[n]={'visible_surface_samples':0}
 layer_layer={}; layer_intersection_faces=collections.defaultdict(dict)
 for a,b in combinations([o.name for o in meshes if o!=body and o!=masked],2):
  aabb1,aabb2=positions[a],positions[b]
  if any(aabb1['max'][i]<aabb2['min'][i] or aabb2['max'][i]<aabb1['min'][i] for i in range(3)):continue
  ps=trees[a].overlap(trees[b]);
  if ps:
   layer_layer[a+' <> '+b]=len(ps)
   layer_intersection_faces[a][b]=set(i for i,j in ps)
   layer_intersection_faces[b][a]=set(j for i,j in ps)
 transparent_hair_hits=0;visibility=collections.Counter(); exposed_layer_crossing=collections.Counter(); intersections_hit=collections.Counter();body_visible=collections.Counter();vis_by_cam={};unexpected_hits=[]
 # One combined scene BVH, preserving original object and face indices, avoids O(meshes x rays).
 allv=[];allf=[];owner=[]
 for n,cs in coords.items():
  if visbody!=body and n==body.name:continue
  off=len(allv);allv.extend(cs);allf.extend(tuple(off+vi for vi in t) for t in faces[n]);owner.extend((n,i) for i in range(len(faces[n])))
 scene_bvh=BVHTree.FromPolygons(allv,allf,all_triangles=True,epsilon=0)
 lo=Vector([min(v[i] for v in allv) for i in range(3)]);hi=Vector([max(v[i] for v in allv) for i in range(3)]);mid=(lo+hi)*.5;size=max((hi-lo).x,(hi-lo).y,(hi-lo).z)*1.10
 # Eight external views at two elevations; 52x68 samples each = 56,576 orthographic rays per pose.
 for az in range(0,360,45):
  for el in (0,40):
   ang=math.radians(az);e=math.radians(el);fromdir=Vector((math.sin(ang)*math.cos(e),-math.cos(ang)*math.cos(e),math.sin(e)))
   right=Vector((math.cos(ang),math.sin(ang),0));up=fromdir.cross(right);cam=mid+fromdir*size*1.5
   cvis=collections.Counter()
   for ix in range(52):
    for iy in range(68):
     org=cam+right*((ix+.5)/52-.5)*size+up*((iy+.5)/68-.5)*size
     rayorg=org;point=None
     for layer in range(25):
      point,normal,face,d=scene_bvh.ray_cast(rayorg,-fromdir,size*3)
      if point is None:break
      n,i=owner[face]
      if alpha_hit(n,i,point,coords,faces)>=.25:break
      transparent_hair_hits+=1;rayorg=point-fromdir*.00001;point=None
     if point is None:continue
     visibility[n]+=1;cvis[n]+=1
     for other,fi in layer_intersection_faces.get(n,{}).items():
      if i in fi:exposed_layer_crossing[n+' visible <> '+other]+=1
     if n==visbody.name:
      if i<len(vis_regions):
       reg=vis_regions[i];body_visible[reg]+=1
       if reg not in ('head_neck_high','hands_possible') and len(unexpected_hits)<100:
        rt=vis_faces[i];cp=sum((vis_rest[v] for v in rt),Vector())/3;wg=collections.Counter()
        for vi in rt:
         for g in visbody.data.vertices[vi].groups:wg[visbody.vertex_groups[g.group].name]+=g.weight
        unexpected_hits.append(dict(region=reg,cam=[az,el],ray=[ix,iy],face=i,rest_center=[float(x) for x in cp],dominant_bones=wg.most_common(3)))
      for lname,fi in intersection_faces.items():
       if i in fi:intersections_hit[lname]+=1
   vis_by_cam[f'{az}@{el}']=dict(cvis)
 r={'pose':k,'bone_flex':{f'elbow_{s}':math.degrees(chain_dir('upperarm_'+s,'lowerarm_'+s).angle(chain_dir('lowerarm_'+s,'hand_'+s))) for s in ['l','r']}|{f'knee_{s}':math.degrees(chain_dir('thigh_'+s,'calf_'+s).angle(chain_dir('calf_'+s,'foot_'+s))) for s in ['l','r']},'mesh_edge_deformation':ratios,'activated_morphs':activated_morphs,'body_true_self_contacts':body_self_report,'transparent_hair_card_hits_skipped':transparent_hair_hits,'body_visible_by_rest_region':dict(body_visible),'unexpected_visible_region_sample_details':unexpected_hits,'visible_nearest_mesh_rays':dict(visibility),'visible_body_intersection_face_rays_by_layer':dict(intersections_hit),'layer_body_contacts':crossings,'layer_layer_contacts':layer_layer,'visible_layer_intersection_face_rays':dict(exposed_layer_crossing),'world_bounds':positions,'camera_hits':vis_by_cam}
 report['poses'].append(r);(out/'audit.json').write_text(json.dumps(report,indent=2));print(k,'bodyself',len(body_self),'newself',len(body_self-body_self_bind),'body visible',dict(body_visible),'visible crossing',dict(intersections_hit),'crossings',[(n,v['body_cross_pairs']) for n,v in crossings.items()],flush=True)
 # Explicitly release all pose BVHs, face/vertex buffers, and evaluated arrays before next pose.
 del trees,coords,faces,positions,allv,allf,owner,scene_bvh,bt,bodyvp,layer_intersection_faces,intersection_faces
 import gc;gc.collect()
print('LAYER_AUDIT_DONE',out/'audit.json',flush=True)
