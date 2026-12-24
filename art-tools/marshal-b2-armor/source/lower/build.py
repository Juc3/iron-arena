import bpy, json, numpy as np, math
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from pathlib import Path
P=Path(__file__).parent;T=P.parent/'marshal-lab/authoring-source/body-assets';rig=bpy.data.objects['MarshalStudio53Rig']
body=bpy.data.objects['Body_Inspection'];a=np.array([v.co for v in body.data.vertices]);created=[]
def material(name,colorpath,roughpath,metal=.78,normal=True):
 m=bpy.data.materials.new(name);m.use_nodes=True;ns=m.node_tree.nodes;ls=m.node_tree.links;pr=ns.get('Principled BSDF');pr.inputs['Metallic'].default_value=metal;pr.inputs['Roughness'].default_value=.49
 def img(path,space):
  n=ns.new('ShaderNodeTexImage');n.image=bpy.data.images.load(str(path),check_existing=True);n.image.colorspace_settings.name=space;n.image.pack();return n
 x=img(colorpath,'sRGB');ls.new(x.outputs['Color'],pr.inputs['Base Color'])
 r=img(roughpath,'Non-Color');ls.new(r.outputs['Color'],pr.inputs['Roughness'])
 if normal:
  n=img(T/'armor_normal.jpg','Non-Color');nm=ns.new('ShaderNodeNormalMap');nm.inputs['Strength'].default_value=.45;ls.new(n.outputs['Color'],nm.inputs['Color']);ls.new(nm.outputs['Normal'],pr.inputs['Normal'])
 return m
mats={k:material('Marshal V8 | forged '+k,P/(k+'-color.jpg'),P/'forged-rough.jpg') for k in ['tasset','cuisse','knee','greave','sabatons']}
brass=material('Marshal V8 | aged brass lower trim',P/'aged-brass-color.jpg',T/'bronze_rough.jpg',.83)
steel=material('Marshal V8 | tempered crease edge',T/'silver_color.jpg',T/'silver_rough.jpg')
dark=material('Marshal V8 | blackened inner plate',T/'obsidian_color.jpg',T/'obsidian_rough.jpg',.60)
def mesh(n,vs,fs,uv,ma,matids,wfunc):
 me=bpy.data.meshes.new(n+'Mesh');me.from_pydata(vs,[],fs);me.update();o=bpy.data.objects.new(n,me);bpy.context.collection.objects.link(o)
 for m in ma:me.materials.append(m)
 layer=me.uv_layers.new(name='UVMap')
 for f in me.polygons:
  f.use_smooth=True;f.material_index=matids[f.index]
  for i in f.loop_indices:layer.data[i].uv=uv[me.loops[i].vertex_index]
 for i,p in enumerate(vs):
  w=wfunc(p)
  for g,v in w.items():
   if v<=1e-6:continue
   vg=o.vertex_groups.get(g) or o.vertex_groups.new(name=g);vg.add([i],v,'REPLACE')
 am=o.modifiers.new('V8 canonical B2 original bind','ARMATURE');am.object=rig;o.parent=rig;o['assembly_module']='lower_armor';created.append(o);return o
def evaluated(o):
 e=o.evaluated_get(bpy.context.evaluated_depsgraph_get());me=e.to_mesh();me.calc_loop_triangles()
 vv=[e.matrix_world@v.co for v in me.vertices];ff=[t.vertices[:] for t in me.loop_triangles];e.to_mesh_clear()
 return vv,ff
def bvh_src(obs,sign=0):
 vs=[];fs=[]
 for o in obs:
  v,f=evaluated(o);offset=len(vs);vs+=v
  for f0 in f:
   if sign and sum(v[i].x for i in f0)/3*sign<.012:continue
   fs.append(tuple(i+offset for i in f0))
 return BVHTree.FromPolygons(vs,fs,all_triangles=True)
trousers=bpy.data.objects['Garment_Trousers'];boots=[o for o in bpy.data.objects if o.name.startswith('Marshal_Regalia_Boots')]
def layerBVH(side,sign):return bvh_src([trousers,*[o for o in boots if o.name.endswith('_'+side)]],sign)
# The outer envelope is reconstructed from true garment/boot cross sections, not independent noisy surface rays.
# Convex section rings smooth across cuff and joint seams while conservatively enclosing the underlying fabric.
allverts=np.vstack([np.array([tuple(v.co) for v in o.data.vertices]) for o in [trousers,bpy.data.objects['Garment_Tunic'],*boots]])
zgrid=np.arange(.10,1.051,.005); Ang=np.arange(144)*math.tau/144; dirs=np.stack((np.cos(Ang),np.sin(Ang)),1)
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
tables={}
for sign in [0,1,-1]:
 C=[];D=[]
 for z in zgrid:
  vv=allverts[(abs(allverts[:,2]-z)<.015)&(abs(allverts[:,0])<.32)]
  if sign:vv=vv[vv[:,0]*sign>.003]
  skin=a[(abs(a[:,2]-z)<.013)&(abs(a[:,0])<.32)]
  if sign:skin=skin[skin[:,0]*sign>.005]
  if len(vv)<8:
   if len(skin)<3:skin=a[(abs(a[:,2]-z)<.035)&(a[:,0]*sign>.003)]
   cc=(skin[:,:2].min(0)+skin[:,:2].max(0))/2;v2=skin[:,:2]-cc
   vv=np.column_stack((cc+v2*(1+.016/np.maximum(np.linalg.norm(v2,axis=1)[:,None],.012)),skin[:,2]))
  H=hull(vv[:,:2]);c=(H.min(0)+H.max(0))/2
  A=H-c;B=np.roll(H,-1,axis=0)-H
  den=dirs[:,0,None]*B[None,:,1]-dirs[:,1,None]*B[None,:,0];den=np.where(abs(den)<1e-12,np.nan,den)
  rr=(A[:,0]*B[:,1]-A[:,1]*B[:,0])[None,:]/den
  uu=(A[None,:,0]*dirs[:,1,None]-A[None,:,1]*dirs[:,0,None])/den
  rad=np.max(np.where((uu>=-1.e-6)&(uu<=1.000001)&(rr>=0),rr,0),axis=1)
  C.append(c);D.append(rad)
 C=np.array(C);D=np.array(D)
 # conservative blend across adjacent samples: maximum near boot cuff followed by gentle smoothing
 R=D.copy()
 for idx in range(len(D)):
  lo=max(0,idx-2);hi=min(len(D),idx+3);R[idx]=np.maximum(D[idx],.97*np.max(D[lo:hi],axis=0)-.002)
 # Low-pass the scan envelope into a forgeable continuous shell. A smoothed broad deficit allowance
 # conservatively covers raised clothing trim without repeating every quilting/cuff ridge in the metal.
 def smooth_axis(q,sigma,axis):
  radius=int(sigma*3);k=np.arange(-radius,radius+1);w=np.exp(-.5*(k/sigma)**2);w/=w.sum()
  if axis==0:
   pad=np.pad(q,((radius,radius),(0,0)),mode='edge')
   return sum(w[j]*pad[j:j+len(q)] for j in range(len(w)))
  return sum(w[j]*np.roll(q,int(k[j]),axis=1) for j in range(len(w)))
 C=smooth_axis(C,3.2,0)
 S=smooth_axis(smooth_axis(R,5.0,0),2.8,1)
 deficit=np.maximum(R-S,0)
 spread=np.array([np.max(deficit[max(0,i-9):min(len(deficit),i+10)],axis=0) for i in range(len(deficit))])
 R=S+smooth_axis(smooth_axis(spread,5.0,0),2.5,1)*.88+.004
 tables[sign]=(C,R)
def envelope(z,sign,theta):
 f=np.clip((z-zgrid[0])/.005,0,len(zgrid)-1.001);i=int(f);t=f-i
 c,r=tables[sign];center=(1-t)*c[i]+t*c[i+1]
 u=(theta%math.tau)/math.tau*144;j=int(u)%144;k=u-int(u)
 radius=(1-t)*((1-k)*r[i,j]+k*r[i,(j+1)%144])+t*((1-k)*r[i+1,j]+k*r[i+1,(j+1)%144])
 return center,radius
def panel(name,bvh,side,sign,top,bottom,halfang,kind,bone,offset=.007,crest=.009,centerbias=0,widthtaper=.11,shape='point',N=40,M=24):
 # Shape plate by z and angular parameters. Longitudinal envelope samples garment and avoids overfitting cuff ridges.
 layers=[];uv=[];fs=[];ids=[]
 for l in range(2):
  for j in range(M+1):
   t=j/M
   for i in range(N+1):
    u=-1+2*i/N;k=abs(u)
    # pointed shield or stepped bevel; preserve joint seam, narrower ends
    z=top*(1-t)+bottom*t
    if shape=='point':z+=.040*k*t**2.1;z-=.017*k*(1-t)**3
    elif shape=='tasset':z+=.079*abs(u-.14*sign)**1.25*t**2;z-=.017*k*(1-t)**3
    elif shape=='knee':z-=.017*k*(1-t)**2;z+=.020*k*t**2
    elif shape=='greave':z-=.030*k*(1-t)**3;z+=.016*k*t**4
    elif shape=='fauld':z+=.010*k*t**2
    width=(1-widthtaper*(t**3+(1-t)**5))
    if shape=='knee':width*=.30+.70*math.sin(math.pi*t)**.74
    theta=-math.pi/2+centerbias*sign+u*halfang*width
    cc,rr=envelope(z,sign,theta);c=(*cc,z)
    # smooth the shaped ridge and thickness/undercut instead of bare skin-conformal sheet
    bevel=math.sin(math.pi*min(i,N-i)/max(1,N*.09)/2) if min(i,N-i)<N*.09 else 1
    ridge=crest*max(0,1-k/.43)*(.45+.55*math.sin(math.pi*t))
    flute=.0016*math.exp(-((k-.52)/.12)**2)*math.sin(math.pi*t)
    radial=rr+offset+ridge+flute
    # outside front face slightly beveled, back face thickness follows cross section
    radial-=.0028*(1-bevel)
    radial-=l*.0034
    x=c[0]+radial*math.cos(theta);y=c[1]+radial*math.sin(theta)
    layers.append((x,y,z));uv.append((i/N,1-j/M))
 K=(N+1)*(M+1)
 for l in range(2):
  for j in range(M):
   for i in range(N):
    q=l*K+j*(N+1)+i;f=(q,q+1,q+N+2,q+N+1)
    fs.append(f if l==0 else f[::-1])
    if l:ids.append(3)
    elif min(i,N-1-i)<1 or min(j,M-1-j)<1:ids.append(1)
    elif min(i,N-1-i)==1 or min(j,M-1-j)==1:ids.append(0)
    else:ids.append(0)
 perimeter=list(range(N+1))+[j*(N+1)+N for j in range(1,M+1)]+[M*(N+1)+i for i in range(N-1,-1,-1)]+[j*(N+1) for j in range(M-1,0,-1)]
 for v,w in zip(perimeter,perimeter[1:]+perimeter[:1]):fs.append((v,v+K,w+K,w));ids.append(1)
 return mesh('Armor_Lower_'+name+'_'+side,layers,fs,uv,[mats[kind],brass,steel,dark],ids,lambda p:{'thigh_'+side.lower():.45,'calf_'+side.lower():.55} if kind=='knee' else {bone:1})
def footplate(name,side,sign,b,ya,yb,offset,bone,nu=32,nv=12):
 # open downward sleeve over shaped real boot top, rounded edges taper to actual ends.
 vs=[];uv=[];fs=[];ms=[]
 left=bpy.data.objects['Marshal_Regalia_Boots_Upper_'+side];A=np.array([v.co for v in left.data.vertices])
 for l in range(2):
  for j in range(nv+1):
   t=j/nv;y=ya+(yb-ya)*t
   # Measured boot foot silhouette stations, smooth low-order shape instead of accidental cuff intersections.
   # Different side center x retained via actual boot lateral mean at reference -0.08m.
   Y=np.array([-.156,-.145,-.130,-.115,-.100,-.085,-.070,-.055,-.040,-.025])
   CX=np.array([.239,.240,.245,.248,.246,.242,.237,.232,.230,.224])
   W=np.array([.006,.022,.036,.046,.056,.062,.063,.063,.062,.060])
   H=np.array([.028,.047,.050,.061,.070,.078,.081,.090,.095,.106])
   sample=A[(abs(A[:,1]+.08)<.012)&(A[:,2]<.12)]
   side_shift=(sample[:,0].min()+sample[:,0].max())*.5-sign*.242
   cx=sign*np.interp(y,Y,CX)+side_shift;width=np.interp(y,Y,W)*.92
   peak=np.interp(y,Y,H)
   for i in range(nu+1):
    u=-1+2*i/nu; x=cx+width*u
    yy=y+.0025*(abs(u)**1.4)*((1-t)-t)
    z=.026+(peak-.026)*max(0,1-u*u)**.44+offset+.002*(1-u*u)-l*.0028
    vs.append((x,yy,z));uv.append((i/nu,1-t))
 K=(nu+1)*(nv+1)
 for l in range(2):
  for j in range(nv):
   for i in range(nu):
    k=l*K+j*(nu+1)+i;f=(k,k+1,k+nu+2,k+nu+1)
    fs.append(f if not l else f[::-1]);ms.append(3 if l else 1 if min(i,nu-1-i)<1 or min(j,nv-1-j)<1 else 0)
 rim=list(range(nu+1))+[j*(nu+1)+nu for j in range(1,nv+1)]+[nv*(nu+1)+i for i in range(nu-1,-1,-1)]+[j*(nu+1) for j in range(nv-1,0,-1)]
 for v,w in zip(rim,rim[1:]+rim[:1]):fs.append((v,v+K,w+K,w));ms.append(1)
 return mesh('Armor_Lower_'+name+'_'+side,vs,fs,uv,[mats['sabatons'],brass,steel,dark],ms,lambda p:{bone:1})
# Single shaped fauld anchored pelvis, avoiding ragged center-front split.
panel('Fauld',None,'Center',0,1.028,.956,1.09,'tasset','pelvis',.019,.008,0,.13,'fauld',48,19)
for side,sign in [('L',1),('R',-1)]:
 s=side.lower();b=layerBVH(side,sign)
 # Long, tapering, overlapped thigh shells instead of repeated rectangular pads.
 panel('Tasset',b,side,sign,.978,.757,1.03,'tasset','thigh_'+s,.022,.017,.37,.18,'tasset',40,34)
 panel('Cuisse',b,side,sign,.835,.628,1.13,'cuisse','thigh_'+s,.012,.015,.18,.14,'tasset',40,34)
 panel('Kneecop',b,side,sign,.663,.510,1.23,'knee','calf_'+s,.021,.021,.03,.28,'knee',44,32)
 panel('Greave_KneeLame',b,side,sign,.522,.467,1.05,'cuisse','calf_'+s,.015,.009,.0,.13,'point',36,18)
 panel('Greave_Shield',b,side,sign,.490,.140,1.28,'greave','calf_'+s,.014,.022,.0,.18,'greave',44,50)
 panel('Greave_AnkleLame',b,side,sign,.161,.113,1.11,'cuisse','calf_'+s,.015,.006,.0,.13,'point',36,18)
 fb=bvh_src([o for o in boots if o.name.endswith('_'+side)],sign)
 footplate('Sabaton_Instep',side,sign,fb,-.030,-.065,.010,'foot_'+s)
 footplate('Sabaton_Articulation_A',side,sign,fb,-.060,-.096,.010,'foot_'+s)
 footplate('Sabaton_Articulation_B',side,sign,fb,-.091,-.121,.010,'ball_'+s)
 footplate('Sabaton_RoundedToe',side,sign,fb,-.116,-.156,.010,'ball_'+s)
# Recaclulate normals
for o in created:
 for sel in bpy.context.selected_objects:sel.select_set(False)
 o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT')
out={'source':'V7 marshal-clothed-v1.blend','rig':rig.name,'bones':len(rig.data.bones),'nodes':[{'name':o.name,'vertices':len(o.data.vertices),'triangles':sum(len(p.vertices)-2 for p in o.data.polygons),'bones':[g.name for g in o.vertex_groups]} for o in created]}
(P/'report.json').write_text(json.dumps(out,indent=2))
bpy.ops.wm.save_as_mainfile(filepath=str(P/'lower-v4.blend'))
