import bpy,math,json,numpy as np,gc
from pathlib import Path
from mathutils import Vector,Quaternion,Matrix
from mathutils.bvhtree import BVHTree
P=Path(__file__).parent;rig=bpy.data.objects['MarshalStudio53Rig'];pb=rig.pose.bones
cloak=[o for o in bpy.data.objects if o.name.startswith('Character_Cloak_')]
trains=[o for o in cloak if 'Train' in o.name]
under=[o for o in bpy.data.objects if o.type=='MESH' and not o.name.startswith(('Character_Cloak_','Marshal_Regalia_Mantle_')) and o.name!='Body_Inspection']
# tighten resting garment, retain modest flare and split. Lower rear train remains free-hanging.
for o in trains:
 for v in o.data.vertices:
  z=v.co.z
  # physical rear clearance upper shell, then taper into a gravity-hanging train.
  d=float(np.interp(z,[.025,.23,.60,.95,1.2,1.34,1.45,1.50,1.55,1.60],[.149,.145,.125,.076,.028,.010,.007,.004,0,0]))
  v.co.y-=d
# shoulder fit: constrain top arch by actual armor top envelope while preserving rear clasp continuity.
def evalmesh(o):
 e=o.evaluated_get(bpy.context.evaluated_depsgraph_get());me=e.to_mesh();me.calc_loop_triangles();v=[e.matrix_world@p.co for p in me.vertices];f=[tuple(t.vertices) for t in me.loop_triangles];e.to_mesh_clear();return v,f
def aggregate(obs):
 vv=[];fs=[];lab=[]
 for o in obs:
  v,f=evalmesh(o);delta=len(vv);vv+=v;fs.extend(tuple(i+delta for i in tri) for tri in f);lab.extend([o.name]*len(f))
 b=BVHTree.FromPolygons(vv,fs,all_triangles=True);del vv,fs;gc.collect();return b,lab
bpy.context.view_layer.update()
shoulder,_=aggregate([o for o in under if o.name.startswith(('Armor_Torso_','Armor_Shoulders_','Garment_Tunic')) or o.name=='Body_ClothedSkin'])
for o in [q for q in cloak if 'ShoulderFold' in q.name]:
 nu,nv=o.get('uv_subdivision');K=(nu+1)*(nv+1);delta=np.zeros(nv+1)
 for j in range(nv+1):
  t=j/nv
  if not .15<t<.79:continue
  vv=[o.data.vertices[j*(nu+1)+i].co for i in range(nu+1)]
  candidate=[]
  for v in vv:
   h=shoulder.ray_cast(Vector((v.x,v.y,1.79)),Vector((0,0,-1)),.45)[0]
   if h is not None and h.z<1.62:candidate.append(v.z-h.z-.012)
  if candidate:
   delta[j]=max(0,min(.030,min(candidate)))*math.sin(math.pi*(t-.15)/.64)**.6
 # smooth across rows; never exceed local measured clearance.
 for j in range(1,nv):delta[j]=min(delta[j],.25*delta[j-1]+.50*delta[j]+.25*delta[j+1])
 for j in range(nv+1):
  for i in range(nu+1):
   for k in [0,K]:o.data.vertices[k+j*(nu+1)+i].co.z-=float(delta[j])
del shoulder
bpy.context.view_layer.update()
# neutral conservative rear correction ONLY via actual ray deficits, smooth enough not to replicate plate seams.
def smoothspread(D,rows=5,cols=5,sigma=2.5):
 n,m=D.shape;X=np.zeros_like(D)
 for j in range(n):
  for i in range(m):X[j,i]=np.max(D[max(0,j-rows):min(n,j+rows+1),max(0,i-cols):min(m,i+cols+1)])
 k=np.arange(-int(sigma*3),int(sigma*3)+1);w=np.exp(-.5*(k/sigma)**2);w/=w.sum();p=len(k)//2
 q=np.pad(X,((p,p),(0,0)),mode='edge');Y=sum(w[j]*q[j:j+n] for j in range(len(w)))
 q=np.pad(Y,((0,0),(p,p)),mode='edge');Z=sum(w[j]*q[:,j:j+m] for j in range(len(w)))
 return np.maximum(D,Z*.93)
collider,labels=aggregate(under)
base_corr={}
for o in trains:
 nu,nv=o.get('uv_subdivision');K=(nu+1)*(nv+1);D=np.zeros(K)
 for i in range(K):
  v=o.data.vertices[i+K].co;h=collider.ray_cast(Vector((v.x,1.8,v.z)),Vector((0,-1,0)),1.8)[0]
  if h is not None:D[i]=max(0,h.y+.015-v.y)
 D=smoothspread(D.reshape(nv+1,nu+1),4,3,2.2).ravel()
 for i,d in enumerate(D):
  o.data.vertices[i].co.y+=float(d);o.data.vertices[i+K].co.y+=float(d)
 base_corr[o.name]=float(D.max())
del collider,labels;gc.collect();bpy.context.view_layer.update()
# Exact viewer-equivalent chain aiming copied from V8 independent audit; no modified bones in the final rest state.
def update():bpy.context.view_layer.update()
def reset():
 for b in pb:b.matrix_basis=Matrix.Identity(4)
 update()
def wh(n):return rig.matrix_world@pb[n].head
def chain(a,b):return (wh(b)-wh(a)).normalized()
def perp(d,p):
 d=Vector(d).normalized();q=Vector(p)-d*d.dot(Vector(p));return q.normalized()
def aim(a,b,target):
 z=pb[a];cur=wh(b)-wh(a);q=cur.normalized().rotation_difference(Vector(target).normalized());m=z.matrix.copy();z.matrix=Matrix.Translation(z.head)@q.to_matrix().to_4x4()@Matrix.Translation(-z.head)@m;update()
def cv(v):x,y,z=v;return Vector((x,-z,y))
def arm(s,t,ang):
 a,b,c='upperarm_'+s,'lowerarm_'+s,'hand_'+s;t=cv(t).normalized();aim(a,b,t);p=perp(t,(0,-1,0));q=math.radians(ang);aim(b,c,t*math.cos(q)+p*math.sin(q))
def leg(s,t,ang,foot):
 a,b,c,d='thigh_'+s,'calf_'+s,'foot_'+s,'ball_'+s;t=cv(t).normalized();aim(a,b,t);p=perp(t,(0,1,0));q=math.radians(ang);aim(b,c,t*math.cos(q)+p*math.sin(q));aim(c,d,foot)
def viewer_pose(name):
 reset();feet={s:chain('foot_'+s,'ball_'+s) for s in 'lr'}
 if name=='stride_R':
  leg('l',(.04,-.94,.36),22,feet['l']);leg('r',(-.04,-.96,-.28),22,feet['r']);arm('l',(.28,-.94,-.18),34);arm('r',(-.28,-.93,.25),40)
 elif name=='stride_L':
  leg('r',(-.04,-.94,.36),22,feet['r']);leg('l',(.04,-.96,-.28),22,feet['l']);arm('r',(-.28,-.94,-.18),34);arm('l',(.28,-.93,.25),40)
 elif name=='crouch':
  leg('l',(.13,-.85,.47),56,feet['l']);leg('r',(-.13,-.85,.47),56,feet['r']);aim('spine_01','spine_02',cv((0,.96,.24)));arm('l',(.35,-.89,.30),47);arm('r',(-.35,-.89,.30),47)
def authored_pose(name,stress=False):
 reset()
 if name.startswith('stride'):
  A='l' if name=='stride_R' else 'r';B='r' if A=='l' else 'l'
  values=[('thigh_'+A,(1,0,0),-22),('thigh_'+B,(1,0,0),22),('calf_'+A,(1,0,0),28),('calf_'+B,(1,0,0),12),('foot_'+A,(1,0,0),-18),('spine_02',(0,0,1),6)]
 else:values=[('thigh_l',(1,0,0),-40),('thigh_r',(1,0,0),-40),('calf_l',(1,0,0),65),('calf_r',(1,0,0),65),('spine_02',(1,0,0),22)]
 for n,axis,deg in values:
  b=pb[n];loc=b.bone.matrix_local.to_quaternion().inverted()@Vector(axis);b.rotation_mode='QUATERNION';b.rotation_quaternion=Quaternion(loc,math.radians(deg))
 update()
# generate pose keys exact linear skin rest shape correction. Both viewer-aligned and stress-authored targets covered.
report={'neutral_fit_max_m':base_corr,'morphs':{}}
for o in trains:o.shape_key_add(name='Basis',from_mix=False)
def zero_keys():
 for o in trains:
  for b in o.data.shape_keys.key_blocks:
   if b.name!='Basis':b.value=0
for pose,key in [('stride_R','CloakStride_R'),('stride_L','CloakStride_L'),('crouch','CloakCrouch')]:
 corrections={o.name:np.zeros(len(o.data.vertices)//2) for o in trains}
 for posefunc in (viewer_pose,authored_pose):
  zero_keys();posefunc(pose);collider,labels=aggregate(under)
  for o in trains:
   ev,_=evalmesh(o);nu,nv=o['uv_subdivision'];K=(nu+1)*(nv+1)
   group={g.index:g.name for g in o.vertex_groups};T={k:np.array((pb[k].matrix@pb[k].bone.matrix_local.inverted()).to_3x3()) for k in group.values()}
   D=np.zeros(K)
   for i in range(K):
    v=ev[i+K];base=o.data.vertices[i+K]
    if base.co.z>1.25:continue
    hit=collider.ray_cast(Vector((v.x,1.8,v.z)),Vector((0,-1,0)),1.8)[0]
    if hit is None:continue
    gain=sum(g.weight*T[group[g.group]][1,1] for g in base.groups)
    D[i]=max(0,min(.33,(hit.y+.022-v.y)/max(.70,gain)))
   corrections[o.name]=np.maximum(corrections[o.name],D)
  del collider,labels;gc.collect()
 zero_keys();reset();state={}
 for o in trains:
  nu,nv=o['uv_subdivision'];K=(nu+1)*(nv+1)
  D=smoothspread(corrections[o.name].reshape(nv+1,nu+1),6,5,3.2).ravel()
  # Smooth broad corrective contour: identical outer/lining vertex delta, thickness invariant.
  shap=o.shape_key_add(name=key,from_mix=False)
  for i,d in enumerate(D):
   if d>0:shap.data[i].co.y+=float(d);shap.data[i+K].co.y+=float(d)
  shap.value=0;state[o.name]={'max_correction_m':float(D.max()),'affected_vertices':int((D>.0001).sum()*2)}
 report['morphs'][key]=state
zero_keys();reset();bpy.context.view_layer.update()
(P/'morph-fit-report.json').write_text(json.dumps(report,indent=2));bpy.ops.wm.save_as_mainfile(filepath=str(P/'cloak-v3-morph.blend'))
