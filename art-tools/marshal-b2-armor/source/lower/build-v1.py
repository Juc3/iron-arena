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
mats={k:material('Marshal V8 | forged '+k,P/(k+'-color.jpg'),T/'obsidian_rough.jpg') for k in ['tasset','cuisse','knee','greave','sabatons']}
brass=material('Marshal V8 | aged brass lower trim',T/'bronze_color.jpg',T/'bronze_rough.jpg',.8)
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
def center_at(z,sign):
 v=a[(a[:,0]*sign>.005)&(abs(a[:,0])<.34)&(abs(a[:,2]-z)<.012)]
 if len(v)<3:return (sign*.18,.04)
 return (.5*(v[:,0].min()+v[:,0].max()),.5*(v[:,1].min()+v[:,1].max()))
def get_radius(b,c,theta):
 d=Vector((math.cos(theta),math.sin(theta),0));q=Vector(c)
 hit=b.ray_cast(q+d*.36,-d,.36)[0]
 if hit is None:return .065
 return max(.023,(hit-q).dot(d))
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
    if shape=='point':z-=.010*(1-k)*t**3;z-=.017*k*(1-t)**3
    elif shape=='knee':z-=.025*k*(1-t)**2;z+=.022*k*t**2
    elif shape=='greave':z-=.030*k*(1-t)**3;z+=.016*k*t**4
    elif shape=='fauld':z+=.010*k*t**2
    c=(*center_at(z,sign),z)
    theta=-math.pi/2+centerbias*sign+u*halfang*(1-widthtaper*(t**3+(1-t)**5))
    rr=get_radius(bvh,c,theta)
    # smooth the shaped ridge and thickness/undercut instead of bare skin-conformal sheet
    bevel=math.sin(math.pi*min(i,N-i)/max(1,N*.09)/2) if min(i,N-i)<N*.09 else 1
    ridge=crest*(1-k)**2*(.45+.55*math.sin(math.pi*t))
    flute=.0028*math.exp(-((k-.52)/.16)**2)*math.sin(math.pi*t)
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
    elif min(i,N-1-i)==1 or min(j,M-1-j)==1:ids.append(2)
    else:ids.append(0)
 perimeter=list(range(N+1))+[j*(N+1)+N for j in range(1,M+1)]+[M*(N+1)+i for i in range(N-1,-1,-1)]+[j*(N+1) for j in range(M-1,0,-1)]
 for v,w in zip(perimeter,perimeter[1:]+perimeter[:1]):fs.append((v,v+K,w+K,w));ids.append(1)
 return mesh('Armor_Lower_'+name+'_'+side,layers,fs,uv,[mats[kind],brass,steel,dark],ids,lambda p:{bone:1})
def footplate(name,side,sign,b,ya,yb,offset,bone,nu=32,nv=12):
 # open downward sleeve over shaped real boot top, rounded edges taper to actual ends.
 vs=[];uv=[];fs=[];ms=[]
 left=bpy.data.objects['Marshal_Regalia_Boots_Upper_'+side];A=np.array([v.co for v in left.data.vertices])
 for l in range(2):
  for j in range(nv+1):
   t=j/nv;y=ya+(yb-ya)*t
   sample=A[(abs(A[:,1]-y)<.014)&(A[:,2]<.15)]
   if len(sample)<4:sample=A[(abs(A[:,1]-y)<.032)&(A[:,2]<.15)]
   xmin,xmax=sample[:,0].min(),sample[:,0].max()
   cx=(xmin+xmax)/2;width=(xmax-xmin)/2*.81
   for i in range(nu+1):
    u=-1+2*i/nu; x=cx+width*u
    yy=y+.0035*(abs(u)**1.4)*((1-t)-t)
    hit=b.ray_cast(Vector((x,yy,.60)),Vector((0,0,-1)))[0]
    # rear .60 ray hits shaft only in non-vamp region; trim to toe arch region.
    z=(hit.z if hit is not None else .028)+offset+.0024*(1-u*u)-l*.0028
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
for side,sign in [('L',1),('R',-1)]:
 s=side.lower();b=layerBVH(side,sign)
 # Two tassets overlapping slightly, each attached to its leg and leaving the inner groin open.
 panel('Fauld',b,side,sign,1.016,.951,1.03,'tasset','pelvis',.017,.005,.27,.09,'fauld',32,18)
 panel('Tasset_Upper',b,side,sign,.961,.843,1.12,'tasset','thigh_'+s,.013,.006,.21,.12,'point',40,24)
 panel('Tasset_Lower',b,side,sign,.852,.738,.98,'tasset','thigh_'+s,.010,.008,.14,.18,'point',40,24)
 panel('Cuisse',b,side,sign,.747,.645,.94,'cuisse','thigh_'+s,.008,.006,.03,.14,'point',36,22)
 panel('Kneecop',b,side,sign,.638,.535,1.24,'knee','calf_'+s,.017,.020,.03,.3,'knee',44,30)
 panel('Greave_KneeLame',b,side,sign,.548,.474,1.04,'cuisse','calf_'+s,.010,.009,.0,.10,'point',36,18)
 panel('Greave_Shield',b,side,sign,.486,.174,1.20,'greave','calf_'+s,.010,.012,.0,.24,'greave',44,50)
 panel('Greave_AnkleLame',b,side,sign,.187,.125,1.18,'cuisse','calf_'+s,.012,.006,.0,.12,'point',36,18)
 fb=bvh_src([o for o in boots if o.name.endswith('_'+side)],sign)
 footplate('Sabaton_Instep',side,sign,fb,-.018,-.054,.008,'foot_'+s)
 footplate('Sabaton_Articulation_A',side,sign,fb,-.052,-.087,.007,'foot_'+s)
 footplate('Sabaton_Articulation_B',side,sign,fb,-.085,-.116,.008,'ball_'+s)
 footplate('Sabaton_RoundedToe',side,sign,fb,-.115,-.146,.006,'ball_'+s)
# Recaclulate normals
for o in created:
 for sel in bpy.context.selected_objects:sel.select_set(False)
 o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT')
out={'source':'V7 marshal-clothed-v1.blend','rig':rig.name,'bones':len(rig.data.bones),'nodes':[{'name':o.name,'vertices':len(o.data.vertices),'triangles':sum(len(p.vertices)-2 for p in o.data.polygons),'bones':[g.name for g in o.vertex_groups]} for o in created]}
(P/'report.json').write_text(json.dumps(out,indent=2))
bpy.ops.wm.save_as_mainfile(filepath=str(P/'lower.blend'))
