import bpy, math, numpy as np,json
from pathlib import Path
from mathutils import Vector,Matrix,Quaternion
from mathutils.bvhtree import BVHTree
P=Path(__file__).parent;T=P.parent/'marshal-lab/authoring-source/body-assets';rig=bpy.data.objects['MarshalStudio53Rig']
# preserve V8 modules untouched; old short mantle hidden solely for new module preview, integrator handles toggles.
old=[o for o in bpy.data.objects if o.name.startswith('Marshal_Regalia_Mantle_')]
for o in old:o.hide_set(True);o.hide_render=True
under=[o for o in bpy.data.objects if o.type=='MESH' and o not in old and o.name!='Body_Inspection']
# exclude tiny relief props in clearance BVH? no, evaluate exact visible mesh volumes.
def evalmesh(o):
 e=o.evaluated_get(bpy.context.evaluated_depsgraph_get());me=e.to_mesh();me.calc_loop_triangles();v=[e.matrix_world@p.co for p in me.vertices];f=[list(t.vertices) for t in me.loop_triangles];e.to_mesh_clear();return v,f
def bvh_scene(obs):
 vv=[];ff=[]
 for o in obs:
  v,f=evalmesh(o);offset=len(vv);vv+=v;ff.extend([tuple(i+offset for i in tri) for tri in f])
 return BVHTree.FromPolygons(vv,ff,all_triangles=True)
bodyBVH=bvh_scene(under)
shoulderBVH=bvh_scene([o for o in under if o.name.startswith(('Armor_Torso_','Armor_Shoulders_','Garment_Tunic')) or o.name=='Body_ClothedSkin'])
def mat(name,tex,rough=.86,metal=0,normal='wool-normal.jpg'):
 m=bpy.data.materials.new(name);m.use_nodes=True;ns=m.node_tree.nodes;ls=m.node_tree.links;bs=ns.get('Principled BSDF');bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough
 img=ns.new('ShaderNodeTexImage');img.image=bpy.data.images.load(str(tex),check_existing=True);img.image.pack();ls.new(img.outputs['Color'],bs.inputs['Base Color'])
 if not metal:
  texr=ns.new('ShaderNodeTexImage');texr.image=bpy.data.images.load(str(P/'wool-rough.jpg'),check_existing=True);texr.image.colorspace_settings.name='Non-Color';texr.image.pack();ls.new(texr.outputs['Color'],bs.inputs['Roughness'])
 n=ns.new('ShaderNodeTexImage');n.image=bpy.data.images.load(str((P/normal) if isinstance(normal,str) else normal),check_existing=True);n.image.colorspace_settings.name='Non-Color';n.image.pack();nm=ns.new('ShaderNodeNormalMap');nm.inputs['Strength'].default_value=.28 if not metal else .22;ls.new(n.outputs['Color'],nm.inputs['Color']);ls.new(nm.outputs['Normal'],bs.inputs['Normal'])
 return m
charcoal=mat('V9 Cloak | antique charcoal wool',P/'charcoal-color.jpg');charcoal_plain=mat('V9 Cloak | plain charcoal wool',P/'charcoal-plain-color.jpg');red=mat('V9 Cloak | oxblood reverse panel',P/'oxblood-color.jpg');lining=mat('V9 Cloak | deep wine lining',P/'lining-color.jpg');hem=mat('V9 Cloak | bound dark hem',P/'hem-color.jpg')
bronze=mat('V9 Cloak | dark bronze clasp',T/'bronze_color.jpg',.48,.78,T/'armor_normal.jpg');edge=mat('V9 Cloak | antique brass clasp rim',T/'gold_color.jpg',.50,.76,T/'armor_normal.jpg')
created=[]
def weight(p,kind='cloak'):
 x,y,z=p
 if kind in ('strap','clasp'):return {'spine_03':1}
 # Upper cloth follows shoulders/spine; long train remains suspended from pelvis+chest.
 t=np.clip((z-1.08)/.37,0,1);t=t*t*(3-2*t)
 # lower cloth follows pelvis, no knee/ankle influences (avoids following leg through folds)
 return {'pelvis':.80*(1-t),'spine_02':.20*(1-t)+.13*t,'spine_03':.87*t}
def mesh(name,vs,fs,uv,materials,inds,kind='cloak'):
 me=bpy.data.meshes.new(name+'Mesh');me.from_pydata(vs,[],fs);me.update();o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o)
 for ma in materials:me.materials.append(ma)
 layer=me.uv_layers.new(name='UVMap')
 for f in me.polygons:
  f.use_smooth=True;f.material_index=inds[f.index]
  for i in f.loop_indices:layer.data[i].uv=uv[me.loops[i].vertex_index]
 for i,p in enumerate(vs):
  for k,w in weight(p,kind).items():
   if w>1e-7:
    g=o.vertex_groups.get(k) or o.vertex_groups.new(name=k);g.add([i],float(w),'REPLACE')
 am=o.modifiers.new('V9 canonical B2 cloak weights','ARMATURE');am.object=rig;o.parent=rig;o['assembly_module']='mantle';o['cloak_role']=kind;created.append(o)
 return o
# actual y rear ray correction for neutral - keep cloak outside armor while preserving authored folds.
def posterior(x,y,z,margin=.012):
 ray=bodyBVH.ray_cast(Vector((x,1.5,z)),Vector((0,-1,0)),1.7)[0]
 return max(y,ray.y+margin) if ray is not None else y
def panel_point(side,u,t):
 sign=side
 # two broad cloth panels; joined near back collar, separated below knee by staggered asymmetric split.
 inner=(-.009*sign)*(1-t)+sign*.058*max(0,(t-.56)/.44)**1.45
 outer=sign*(.183+.235*t**.83)
 x=inner+(outer-inner)*u
 ztop=1.553-.055*u**1.72
 h=.102+.070*u+.045*math.sin(5.0*u+side*1.2)+.023*math.sin(19*u+side*2.1)+(.047 if side==1 else 0)
 z=ztop*(1-t)+h*t+.013*math.sin(27*u+side*4.1)*t**8
 # broad rear spread, softly wrapping outer side below armored shoulder and around trailing boot contour.
 # Smooth conservative backplate contour, based on exact V8 measured rear profile.
 # No one-ray bumps: broad drape continues past waist instead of conforming to each armor edge.
 zs=[.05,.24,.60,.94,1.20,1.34,1.45,1.48,1.50,1.525,1.55,1.60]
 ys=[.465,.465,.430,.347,.285,.265,.265,.250,.235,.207,.176,.132]
 y=float(np.interp(z,zs,ys))-.096*u*u*t*t
 # deeper swept mid-panel to clear trailing leg; outside train curls toward side.
 y+=.040*math.exp(-((u-.48)/.32)**2)*t**2.3
 amp=.003+.017*t**1.13
 phase=(u*4.40+.18*math.sin(t*2.8+side)+.16*t*u)*math.tau
 y+=amp*(.67*math.sin(phase)+.31*math.sin(phase*.48+1.6)+.13*math.sin(phase*1.71-.3))
 x+=.011*math.sin(u*math.tau*3.3+side)*t**1.4*math.sin(math.pi*t*.92)
 # modest shoulder softness; collar attachments physically continue from upper edge.
 y=max(y,posterior(x,y,z,.016)) if z<1.13 else y
 # slight overlapping seam near upper center; leave seam open at lower split
 if side<0:y+=.0035*(1-u)*(1-t)
 return (x,y,z)
def cloth(name,fn,nu,nv,outer,inner,thickness=.0028,kind='cloak'):
 # two real material surfaces and closed hem, no duplicated floating outline.
 points=[tuple(fn(i/nu,j/nv)) for j in range(nv+1) for i in range(nu+1)];K=len(points)
 normals=[]
 for j in range(nv+1):
  for i in range(nu+1):
   u=Vector(points[j*(nu+1)+min(nu,i+1)])-Vector(points[j*(nu+1)+max(0,i-1)])
   v=Vector(points[min(nv,j+1)*(nu+1)+i])-Vector(points[max(0,j-1)*(nu+1)+i])
   n=u.cross(v).normalized()
   if n.y<0:n=-n
   normals.append(n)
 vs=[];uv=[];fs=[];ids=[]
 for k in range(2):
  for i,p in enumerate(points):
   n=normals[i];q=Vector(p)+(0 if not k else -thickness)*n
   vs.append(tuple(q));uv.append(((i%(nu+1))/nu,1-(i//(nu+1))/nv))
 for k in range(2):
  for j in range(nv):
   for i in range(nu):
    v=k*K+j*(nu+1)+i;f=(v,v+1,v+nu+2,v+nu+1)
    fs.append(f if k==0 else f[::-1]);ids.append(k)
 rim=list(range(nu+1))+[j*(nu+1)+nu for j in range(1,nv+1)]+[nv*(nu+1)+i for i in range(nu-1,-1,-1)]+[j*(nu+1) for j in range(nv-1,0,-1)]
 for a,b in zip(rim,rim[1:]+rim[:1]):fs.append((a,a+K,b+K,b));ids.append(2)
 ob=mesh(name,vs,fs,uv,[outer,inner,hem],ids,kind)
 ob['uv_subdivision']=(nu,nv);return ob,points,normals,rim
for side,tag in [(-1,'L'),(1,'R')]:
 ob,_,_,_=cloth('Character_Cloak_Train_'+tag,lambda u,t,side=side:panel_point(side,u,t),66,92,charcoal if side<0 else charcoal_plain,lining)
# broad offset deep red overlayer along one side, naturally curling and extending slightly, visible from front/profile.
def red_point(u,t):
 q=.35+.65*u
 x,y,z=panel_point(1,q,t)
 x+=.014*t*(.4+.6*u);y+=.010+.009*math.sin(u*math.pi)*t;z-=.027*t**5
 return x,y,z
cloth('Character_Cloak_OxbloodTrain',red_point,40,83,red,lining)
# shoulder folds: ray-fit over actual armor, wrapping continuously from back textile toward upper breastplate.
def strap_point(sign,u,t):
 # Smooth, explicit wrap around the outer gorget, not a radial ray that can accidentally hit face/neck.
 x=sign*(.144+(u-.5)*(.047-.010*t))
 knots=[0,.13,.28,.43,.56,.72,.87,1]
 yy=[.239,.204,.130,.053,-.021,-.105,-.171,-.211]
 zz=[1.497,1.535,1.580,1.608,1.602,1.556,1.496,1.431]
 # cubic Hermite via Catmull-like interpolating tangent, continuous path.
 def herm(vals):
  j=max(0,min(len(knots)-2,np.searchsorted(knots,t)-1));a,b=knots[j],knots[j+1];q=(t-a)/(b-a)
  m0=(vals[j+1]-vals[max(0,j-1)])/(knots[j+1]-knots[max(0,j-1)])
  m1=(vals[min(len(vals)-1,j+2)]-vals[j])/(knots[min(len(vals)-1,j+2)]-knots[j])
  return (2*q**3-3*q*q+1)*vals[j]+(-2*q**3+3*q*q)*vals[j+1]+(q**3-2*q*q+q)*(b-a)*m0+(q**3-q*q)*(b-a)*m1
 y=herm(yy)+.0022*math.sin(u*math.tau)*math.sin(math.pi*t)
 z=herm(zz)+.0032*math.cos(u*math.tau+1)*math.sin(math.pi*t)
 return (x,y,z)
straps=[]
for sign,tag in [(-1,'L'),(1,'R')]:
 ob,pts,n,_=cloth('Character_Cloak_ShoulderFold_'+tag,lambda u,t,sign=sign:strap_point(sign,u,t),24,45,red,lining,.0025,'strap')
 straps.append((tag,strap_point(sign,.5,.92)))
# forged ceremonial cloak brooch: closed low dome in front of red folds; embossed ring and sun rays are geometry.
def clasp(tag,p):
 cx,cy,cz=p;cy-=.004;N=40;vs=[];uv=[];fs=[];ids=[]
 for r,y in [(0,cy-.007),(.010,cy-.007),(.019,cy-.004),(.021,cy-.002),(.020,cy+.001),(.0,cy+.001)]:
  for j in range(N):
   a=math.tau*j/N;vs.append((cx+r*math.cos(a),y,cz+r*math.sin(a)));uv.append((.5+.5*(r/.021)*math.cos(a),.5+.5*(r/.021)*math.sin(a)))
 for k in range(5):
  for j in range(N):
   a=k*N+j;b=k*N+(j+1)%N;fs.append((a,b,b+N,a+N));ids.append(1 if k in (1,2,3) else 0)
 ob=mesh('Character_Cloak_Clasp_'+tag,vs,fs,uv,[bronze,edge],ids,'clasp')
 # center star ray relief as small raised metal diamonds integrated mesh
 vs=[];uv=[];fs=[];ids=[]
 for j in range(8):
  a=math.tau*j/8;X=math.cos(a);Z=math.sin(a);p0=len(vs)
  for rr,ww in [(.004,0),(.011,.0019),(.016,0),(.011,-.0019)]:
   vs.append((cx+X*rr-Z*ww,cy-.009,cz+Z*rr+X*ww));uv.append((.5+X*rr/.04,.5+Z*rr/.04))
  fs.append((p0,p0+1,p0+2,p0+3));ids.append(0)
 mesh('Character_Cloak_ClaspSun_'+tag,vs,fs,uv,[edge],ids,'clasp')
for tag,p in straps:clasp(tag,p)
# Recalculate winding normals. Save canonical model without preview setup.
for o in created:
 for sel in bpy.context.selected_objects:sel.select_set(False)
 o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT')
report={'source':'marshal-armored-v8.blend','rig':rig.name,'bones':len(rig.data.bones),'old_mantle_preserved_names':[o.name for o in old],'modules':[{'name':o.name,'vertices':len(o.data.vertices),'triangles':sum(len(f.vertices)-2 for f in o.data.polygons),'weights':[g.name for g in o.vertex_groups],'role':o.get('cloak_role')} for o in created]}
(P/'report.json').write_text(json.dumps(report,indent=2))
bpy.ops.wm.save_as_mainfile(filepath=str(P/'cloak-v2.blend'))
