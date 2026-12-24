"""Independent read-only GLB audit in Blender. Usage blender -b -t 4 -noaudio --python audit_candidate.py -- INPUT.glb OUTDIR [--render]"""
import bpy,sys,pathlib,json,math,collections,hashlib
from mathutils import Vector,Quaternion,Matrix
from mathutils.bvhtree import BVHTree
from statistics import median
args=sys.argv[sys.argv.index('--')+1:]
asset=pathlib.Path(args[0]).resolve();out=pathlib.Path(args[1]).resolve();out.mkdir(parents=True,exist_ok=True);render='--render' in args
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(asset))
rigs=[o for o in bpy.context.scene.objects if o.type=='ARMATURE']
assert len(rigs)==1, f'expected exactly one rig, found {len(rigs)}'
rig=rigs[0];pb=rig.pose.bones
shapes={b.custom_shape for b in pb if b.custom_shape}
meshes=[o for o in bpy.context.scene.objects if o.type=='MESH' and not o.hide_render and o not in shapes]
for o in shapes:o.hide_render=True
assert meshes
# Exclude silent bind/rest culling and record actual mesh weights. Most detailed active mesh is the body source.
def has_skin(o):return any(m.type=='ARMATURE' and m.object==rig for m in o.modifiers)
deformed=[m for m in meshes if has_skin(m)];assert deformed
body=next((m for m in deformed if 'body' in m.name.lower() and len(m.data.vertices)>1000),max(deformed,key=lambda o:len(o.data.vertices)))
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
# Mesh topology and rest adjacency: weld coincident UV-seam copies to avoid false positives.
class MeshAudit:
 def __init__(self,o):
  self.o=o;o.data.calc_loop_triangles();self.faces=[tuple(t.vertices) for t in o.data.loop_triangles]
  vv=position(o);self.rest=vv;mapping={};self.weld=[mapping.setdefault(tuple(round(x,6) for x in v),len(mapping)) for v in vv]
  self.triids=[set(self.weld[i] for i in t) for t in self.faces]
  self.edge_faces=collections.Counter();self.edges={}
  self.neighbors=collections.defaultdict(set)
  for i,j,k in self.faces:
   for a,b in [(i,j),(j,k),(k,i)]:
    ca,cb=self.weld[a],self.weld[b]
    if ca==cb:continue
    ek=tuple(sorted((ca,cb)));self.edge_faces[ek]+=1
    self.edges.setdefault(ek,(a,b));self.neighbors[ca].add(cb);self.neighbors[cb].add(ca)
  unseen=set(range(len(mapping))); comps=[]
  while unseen:
   s=unseen.pop();stack=[s];n=1
   while stack:
    q=stack.pop()
    for v in self.neighbors[q]:
     if v in unseen:unseen.remove(v);stack.append(v);n+=1
   comps.append(n)
  self.comps=sorted(comps,reverse=True)
  self.weights=[]
  for v in o.data.vertices:
   names=[(o.vertex_groups[g.group].name,g.weight) for g in v.groups if g.group<len(o.vertex_groups)]
   names.sort(key=lambda t:t[1],reverse=True);self.weights.append(names)
  self.fam=[]
  def family(s):
   side='L' if s.endswith('_l') or s.endswith('.L') else 'R' if s.endswith('_r') or s.endswith('.R') else ''
   sl=s.lower()
   if 'lowerarm' in sl or 'upperarm' in sl or 'clavicle' in sl:return 'arm'+side
   if any(t in sl for t in ['hand','thumb','index','middle','ring','pinky']):return 'hand'+side
   if any(t in sl for t in ['thigh','calf']):return 'leg'+side
   if 'foot' in sl or 'ball' in sl:return 'foot'+side
   if 'head' in sl or 'neck' in sl:return 'headneck'
   return 'torso'
  for t in self.faces:
   acc=collections.Counter()
   for vi in t:
    for name,w in self.weights[vi]:acc[family(name)]+=w
   self.fam.append(acc.most_common(1)[0][0] if acc else 'static')
  self.weld_count=len(mapping);self.skin=has_skin(o)
 def structural(self):
  sums=[sum(w for _,w in ws) for ws in self.weights]
  return {'mesh':self.o.name,'vertices':len(self.rest),'triangles':len(self.faces),'welded_vertices':self.weld_count,'components':self.comps[:20],'boundary_edges':sum(x==1 for x in self.edge_faces.values()),'nonmanifold_edges':sum(x>2 for x in self.edge_faces.values()),'skin':self.skin,'unweighted':sum(v<1e-8 for v in sums) if self.skin else None,'max_weight_sum_error':max(abs(v-1) for v in sums) if self.skin else None}
 def sample(self):
  z=self.o.evaluated_get(bpy.context.evaluated_depsgraph_get());v=[z.matrix_world@p.co for p in z.data.vertices]
  assert len(v)==len(self.rest)
  tree=BVHTree.FromPolygons(v,self.faces,all_triangles=True,epsilon=0)
  pairs=[(i,j) for i,j in tree.overlap(tree) if i<j and self.triids[i].isdisjoint(self.triids[j])]
  counts=collections.Counter('/'.join(sorted([self.fam[i],self.fam[j]])) for i,j in pairs)
  ratio=[];areas=[]
  for a,b in self.edges.values():
   r=(self.rest[a]-self.rest[b]).length;d=(v[a]-v[b]).length
   if r>.0005:ratio.append(d/r)
  for a,b,c in self.faces:
   old=(self.rest[b]-self.rest[a]).cross(self.rest[c]-self.rest[a]).length
   if old>1e-7:areas.append((v[b]-v[a]).cross(v[c]-v[a]).length/old)
  ratio.sort();areas.sort()
  def pct(a,p):return a[min(len(a)-1,round(p*(len(a)-1)))] if a else None
  move=max((a-b).length for a,b in zip(v,self.rest))
  # LBS topology: compare local collisions to bind, not merely absolute count.
  return v,tree,set(pairs),{'self_nonadjacent_pairs':len(pairs),'pair_regions':dict(counts),'max_motion_m':move,'edge_ratio_p01_p50_p99_max':[pct(ratio,x) for x in [.01,.5,.99,1]],'triangle_area_ratio_p01_p99':[pct(areas,x) for x in [.01,.99]],'edge_count_below_half':sum(x<.5 for x in ratio),'edge_count_above_1p5':sum(x>1.5 for x in ratio),'finite':all(math.isfinite(c) for p in v for c in p),'bounds':[xyz(Vector(tuple(min(p[i] for p in v) for i in range(3)))),xyz(Vector(tuple(max(p[i] for p in v) for i in range(3))))]}
audits=[MeshAudit(o) for o in meshes]
auditbody=next(x for x in audits if x.o==body)
report={'asset':asset.name,'sha256':hashlib.sha256(asset.read_bytes()).hexdigest(),'body':body.name,'height_m':height,'forward_sign':front_sign,'bones':len(pb),'mesh_structural':[a.structural() for a in audits],'poses':[]}
# World landmarks in bind. Widths from central torso and no arms, where applicable.
report['bind_joint_landmarks']={b.name:{'head':xyz(wh(b)),'tail':xyz(wt(b)),'length_m':(wt(b)-wh(b)).length,'head_height_fraction':(wh(b).z-base_min)/height} for b in pb}
def length(n):return (wt(pb[n])-wh(pb[n])).length
def width_at(z,limit=.25):
 v=[p for p in body_base if abs((p.z-base_min)/height-z)<.012 and abs(p.x)<limit]
 if not v:return None
 return [max(p.x for p in v)-min(p.x for p in v),max(p.y for p in v)-min(p.y for p in v)]
report['torso_width_depth_m']={str(t):width_at(t) for t in [.49,.55,.60,.65,.70,.75,.80]}
report['ratios']={'shoulder_joint_span_over_height':(wh(pb['upperarm_l'])-wh(pb['upperarm_r'])).length/height,'hip_joint_span_over_height':(wh(pb['thigh_l'])-wh(pb['thigh_r'])).length/height,'left_arm_chain_over_height':(length('upperarm_l')+length('lowerarm_l')+length('hand_l'))/height,'left_leg_chain_over_height':(length('thigh_l')+length('calf_l'))/height,'forearm_upperarm_ratio':length('lowerarm_l')/length('upperarm_l'),'calf_thigh_ratio':length('calf_l')/length('thigh_l')}
# Same-frame render preserves exported materials. Use studio Workbench to avoid GPU requirement.
if render:
 scene=bpy.context.scene
 scene.render.engine='BLENDER_WORKBENCH';scene.render.resolution_x=760;scene.render.resolution_y=860;scene.render.resolution_percentage=100
 scene.display.shading.light='STUDIO';scene.display.shading.studio_light='paint.sl'
 scene.display.shading.color_type='MATERIAL';scene.display.shading.show_shadows=True
 scene.display.shading.show_cavity=True;scene.display.shading.cavity_type='BOTH'
 scene.display.shading.background_type='WORLD';scene.world=bpy.data.worlds.new('Audit World');scene.world.color=(.055,.055,.055)
 scene.render.image_settings.file_format='PNG'
 cam_data=bpy.data.cameras.new('AuditCam');camera=bpy.data.objects.new('AuditCam',cam_data);scene.collection.objects.link(camera);scene.camera=camera
 cam_data.type='ORTHO';cam_data.ortho_scale=height*1.16
 def render_view(k,az):
  dist=height*4;location=center+Vector((math.sin(az)*dist,front_sign*math.cos(az)*dist,.3))
  camera.location=location;camera.rotation_euler=(center-camera.location).to_track_quat('-Z','Y').to_euler()
  scene.render.filepath=str(out/f'{k}.png');bpy.ops.render.render(write_still=True)
baseline={}
for k in poses:
 apply(k);measured={}
 for chain,n1,n2 in [('elbow_l','upperarm_l','lowerarm_l'),('elbow_r','upperarm_r','lowerarm_r'),('knee_l','thigh_l','calf_l'),('knee_r','thigh_r','calf_r')]:measured[chain]=angle(n1,n2)
 results=[];trees={}
 for aa in audits:
  v,tree,pairs,rr=aa.sample();trees[aa.o.name]=(aa,v,tree)
  if k=='bind':baseline[aa.o.name]=pairs
  new=pairs-baseline[aa.o.name]
  count=collections.Counter('/'.join(sorted([aa.fam[i],aa.fam[j]])) for i,j in new)
  rr['mesh']=aa.o.name;rr['new_pairs_vs_bind']=len(new);rr['new_pair_regions']=dict(count);results.append(rr)
 inter=[]
 for name,(aa,v,t) in trees.items():
  if aa is auditbody:continue
  _,b,bt=trees[body.name]
  overlap=bt.overlap(t);c=collections.Counter('/'.join(sorted([auditbody.fam[i],aa.fam[j]])) for i,j in overlap)
  # Surface overlap counts are geometry crossings, not enclosed/covered-face signed distance validity.
  inter.append({'mesh':name,'body_cross_pairs':len(overlap),'regions':dict(c)})
 report['poses'].append({'pose':k,'actual_angles_deg':measured,'meshes':results,'body_other_crossings':inter})
 print('POSE',k,measured,[(x['mesh'],x['self_nonadjacent_pairs'],x['new_pairs_vs_bind']) for x in results],[(x['mesh'],x['body_cross_pairs']) for x in inter],flush=True)
 if render and k in ['bind','relaxed','left_raise','left_flex_90','left_flex_120','crouch','stride']:
  render_view(k+'-threequarter',math.pi/5)
  if k in ['relaxed','left_flex_90','crouch']:render_view(k+'-front',0);render_view(k+'-side',math.pi/2)
(out/'audit.json').write_text(json.dumps(report,indent=2))
print('AUDIT_DONE',str(out/'audit.json'),flush=True)
