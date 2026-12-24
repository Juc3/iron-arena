import bpy,math,numpy as np,random,pathlib,json
from mathutils import Vector,Matrix,Quaternion
from mathutils.bvhtree import BVHTree
from math import sin,cos,pi,exp,sqrt
root=pathlib.Path(__file__).resolve().parent
src=root.parent/'marshal-body-v8-assembly/marshal-armored-v8.blend'
bpy.ops.wm.open_mainfile(filepath=str(src),load_ui=False,use_scripts=False)
scene=bpy.context.scene;rig=next(o for o in scene.objects if o.type=='ARMATURE')
body=bpy.data.objects['Body_Inspection'];body.hide_set(False)
for o in scene.objects:
 if o.name=='Body_Inspection':o.hide_render=True
 elif o.type=='MESH':o.hide_render=False;o.hide_set(False)
# Read the face specialist's exact V9 sculpt correspondence; crown/back remain B2.
after=np.load(root.parent/'marshal-body-v9-head/head_displacements.npz')['after']
verts=[Vector(v) for v in after]
for nam in ('Body_Inspection','Body_ClothedSkin'):
 ob=bpy.data.objects[nam]
 if len(ob.data.vertices)==len(after):
  for i,v in enumerate(ob.data.vertices):v.co=verts[i]
  ob.data.update()
faces=[tuple(f.vertices)for f in body.data.polygons if f.center.z>1.595]
bvh=BVHTree.FromPolygons(verts,faces)
body.hide_set(True)
rng=random.Random(824913)
def clamp(t,a=0,b=1):return max(a,min(b,t))
def smooth(t):t=clamp(t);return t*t*(3-2*t)
def norm(v):return v.normalized() if v.length>1e-9 else Vector((0,0,1))
center=Vector((0,-.045,1.745))
def sphere(theta,phi):
 return Vector((sin(theta)*sin(phi),-cos(theta)*sin(phi),cos(phi)))
def scalp(d):
 d=norm(d);p,n,i,dist=bvh.ray_cast(center+d*.40,-d,.45)
 if p is None: return center+d*.10,d
 return p,norm(n if n.dot(d)>0 else d)
def face(x,z):
 p,n,i,dist=bvh.ray_cast(Vector((x,-.40,z)),Vector((0,1,0)),.48)
 if p is None:return None
 return p,norm(n)
# Original layered silver-strand card textures. A softly uneven silhouette, fine individual
# strand paths and root-to-tip pigments are packed into the same RGBA image for glTF.
def texture(tag,shade,seed):
 rr=np.random.default_rng(seed);W=192;H=384
 v,u=np.mgrid[0:H,0:W].astype(np.float32);u/=W-1;v/=H-1
 alpha=np.zeros((H,W),np.float32);rgb=np.zeros((H,W,3),np.float32)
 for i in range(36):
  x0=.08+.84*(i/(35)) + rr.uniform(-.012,.012)
  wave=rr.uniform(.006,.020)*np.sin(v*rr.uniform(5,10)+rr.uniform(0,6.3))
  taper=1-(v**rr.uniform(1.2,2.5))*.65
  xp=.5+(x0-.5)*taper + wave
  width=rr.uniform(.008,.017)*(1-.55*v)
  strand=np.exp(-((u-xp)/width)**2*1.5)
  # Slightly staggered roots and split end lengths; no obvious identical card tip.
  end=rr.uniform(.76,1.05);start=rr.uniform(-.015,.065)
  strand*=np.clip((v-start)/.035,0,1)*np.clip((end-v)/.065,0,1)
  bright=shade*rr.uniform(.70,1.15)*(.56+.44*np.clip(v*2.5,0,1))
  col=np.array([bright*.985,bright,bright*1.025],dtype='f')
  mask=strand>alpha
  for c in range(3):rgb[:,:,c]=np.where(mask,col[c],rgb[:,:,c])
  alpha=np.maximum(alpha,strand)
 # fine strands are deliberate alpha rather than solid sheets.
 alpha=np.clip(alpha*1.46,0,1)
 # image Blender pixel values raw linear/sRGB interpreted as declared.
 data=np.concatenate([np.clip(rgb,0,1),alpha[:,:,None]],axis=2).astype('f')
 im=bpy.data.images.new(tag,width=W,height=H,alpha=True,float_buffer=False);im.colorspace_settings.name='sRGB';im.pixels.foreach_set(data.reshape(-1));im.pack()
 return im
mats=[]
for name,shade,seed in [('Silver root charcoal',.39,1),('Ash silver layered strands',.58,2),('Ivory silver highlights',.79,3),('Brows smoky silver',.29,4)]:
 im=texture('V9 '+name,shade,seed)
 m=bpy.data.materials.new('V9 '+name);m.use_nodes=True;m.use_backface_culling=False
 m.surface_render_method='DITHERED'
 nd=m.node_tree.nodes;lk=m.node_tree.links;bs=nd.get('Principled BSDF');bs.inputs['Roughness'].default_value=.63;bs.inputs['Specular IOR Level'].default_value=.29
 tex=nd.new('ShaderNodeTexImage');tex.image=im;tex.extension='CLIP';lk.new(tex.outputs['Color'],bs.inputs['Base Color']);lk.new(tex.outputs['Alpha'],bs.inputs['Alpha'])
 mats.append(m)
class Cards:
 def __init__(self,name):self.name=name;self.ps=[];self.fs=[];self.uv=[];self.mat=[];self.meta=[]
 def card(self,path,normals,width,material,twist=0,taper=1.0):
  N=len(path);off=len(self.ps)
  for i,p in enumerate(path):
   t=i/(N-1);direction=norm(path[min(i+1,N-1)]-path[max(i-1,0)]);n=norm(normals[i]);side=norm(n.cross(direction))
   if side.length<.001:side=norm(Vector((0,0,1)).cross(direction))
   # Twisted silky ribbon with cambered cross-section and taper.
   other=norm(direction.cross(side));a=twist*sin(pi*t)+.12*sin(7*t)
   side=norm(side*cos(a)+other*sin(a))
   w=width*(.60+.40*sin(pi*t))*(1-.78*t**2)
   w=max(w,width*.08)
   self.ps.extend([p-side*w*.5,p+n*w*.055,p+side*w*.5]);self.uv.extend([(0,t),(.5,t),(1,t)])
  for i in range(N-1):
   a=off+i*3
   self.fs.extend([(a,a+1,a+4,a+3),(a+1,a+2,a+5,a+4)])
   self.mat.extend([material,material])
  self.meta.append((off,N,width,material))
 def finish(self):
  me=bpy.data.meshes.new(self.name+' strand mesh');me.from_pydata(self.ps,[],self.fs);me.update()
  o=bpy.data.objects.new(self.name,me);scene.collection.objects.link(o);o.parent=rig;o.matrix_parent_inverse=Matrix.Identity(4);o.matrix_basis=Matrix.Identity(4)
  for m in mats:me.materials.append(m)
  for f,i in zip(me.polygons,self.mat):f.material_index=i;f.use_smooth=True
  uv=me.uv_layers.new(name='StrandUV')
  for l in me.loops:uv.data[l.index].uv=self.uv[l.vertex_index]
  g=o.vertex_groups.new(name='head');g.add(list(range(len(self.ps))),1,'REPLACE');mod=o.modifiers.new('Canonical head skin','ARMATURE');mod.object=rig;o['assembly_module']='beard' if 'Beard' in self.name else 'hair';o['card_count']=len(self.meta);o['attachment_bone']='head'
  return o
h=Cards('Character_Hair_SweptLayers')
# variable natural receding hairline around frontal temples, full back nape.
def hairline(theta):
 a=abs(theta)
 if a<.35:return .88+.06*a/.35
 if a<1.0:return .94+.17*(a-.35)/.65
 if a<1.65:return 1.11+.47*(a-1.0)/.65
 return 1.58+.55*(a-1.65)/(pi-1.65)
def makehair(theta,phi,layer,width,kind=0):
 s=1 if theta>=.12 else -1
 start=sphere(theta,phi)
 # a left-of-center part gives asymmetric natural comb paths, moving rearwards
 desttheta=s*(2.69+rng.uniform(-.23,.31))
 destphi=1.90+rng.uniform(-.10,.30)
 end=sphere(desttheta,destphi)
 if kind==1:
  # back nape layers follow shorter wrap, not a dense smooth helmet.
  desttheta=theta+rng.uniform(-.23,.23);destphi=min(2.30,phi+.36+rng.uniform(.02,.22));end=sphere(desttheta,destphi)
 if abs(theta)<1.1 or phi<.8:
  mid=norm(Vector((s*(.22+abs(theta)*.12),.13,.94)))
 else:
  mid=norm(start*.57+end*.43+Vector((0,0,.22)))
 if kind==1:mid=norm(start*.55+end*.45)
 lift0=rng.uniform(.0015,.004)
 extra=rng.uniform(.004,.013)+layer*.0025
 tail=rng.uniform(.007,.022)+layer*.0015
 phase=rng.uniform(0,2*pi);path=[];ns=[]
 for j in range(17):
  t=j/16;d=norm(start*(1-t)**2+mid*2*t*(1-t)+end*t*t)
  p,n=scalp(d)
  lateral=norm(n.cross(Vector((0,1,.33))))
  lift=lift0+extra*sin(pi*t)**.8+tail*smooth((t-.72)/.28)
  # wind-swept waves and wisps taper on the nape, avoid shoulder collar.
  swing=lateral*(.0040*sin(8*t+phase)*sin(pi*t))
  v=p+n*lift+swing
  v.y+=.020*smooth((t-.76)/.24)
  v.z=max(1.644,v.z-.016*smooth((t-.77)/.23))
  path.append(v);ns.append(n)
 # remove triangular erratic corners caused by ray striking ear peaks or nape boundary.
 for smoothpass in range(3):
  new=[path[0]]
  for j in range(1,len(path)-1):
   p=(path[j-1]+path[j]*2+path[j+1])*.25
   q,nn,fi,di=bvh.find_nearest(p)
   if q is not None and (p-q).dot(nn)<.0018:p=q+nn*.0018
   new.append(p)
  new.append(path[-1]);path=new
 mat=rng.choices([0,1,2],[.30,.53,.17] if layer==0 else [.10,.58,.32])[0]
 h.card(path,ns,width,mat,rng.uniform(-.7,.7))
# dense layered root arrangement without a separate scalp cap.
# Progressively lay short base layers then long highlights, not a flat helmet.
for layer,n in [(0,64),(1,78),(2,54)]:
 for i in range(n):
  theta=-pi+2*pi*(i+.45+rng.uniform(-.35,.35))/n
  phi=hairline(theta)*(rng.uniform(.67,1.01) if layer==0 else rng.uniform(.38,.99))
  if abs(theta-.11)<.15 and layer>0:theta+=.17 if theta>.11 else -.18
  makehair(theta,phi,layer,rng.uniform(.010,.020) if layer==0 else rng.uniform(.007,.015))
# crown and side locks layering; short nape row
for i in range(56):
 theta=-pi+2*pi*(i+rng.random())/56
 phi=rng.uniform(.12,.72)
 makehair(theta,phi,1,rng.uniform(.008,.014))
for i in range(68):
 theta=rng.choice([-1,1])*rng.uniform(1.42,pi);phi=hairline(theta)*rng.uniform(.80,.98)
 makehair(theta,phi,0,rng.uniform(.009,.017),1)
# intentionally visible loose silver wisps with thinner cards that lift off the upper silhouette
for i in range(22):
 theta=rng.uniform(-1.02,1.32);phi=rng.uniform(.30,hairline(theta)*.84)
 makehair(theta,phi,3,rng.uniform(.0019,.0038))
hair=h.finish()
# sideburns and beard: localized skin roots are projected to actual face surface, pointed chin.
be=Cards('Character_Beard_ChinAndSideburns')
def beard_card(x,z,targetx,targetz,length,material,width):
 res=face(x,z)
 if res is None:return
 p,n=res;path=[];ns=[]
 for i in range(10):
  t=i/9;xx=x+(targetx-x)*t;zz=z+(targetz-z)*t
  q=face(xx,max(1.616,zz))
  qpos,qn=q if q is not None else (p,n)
  if zz<1.616:qpos.z=zz;qpos.y-=.011*smooth((1.616-zz)/.025)
  v=qpos+qn*(.0014+length*sin(pi*t*.68));v.z=zz
  v.x+=.0016*sin(t*pi*2)*sin(pi*t)
  path.append(v);ns.append(qn)
 be.card(path,ns,width,material,rng.uniform(-.32,.32))
# cheeks and mandibular line: sparse gray roots at sides, fuller chin kept below lip.
for side in (-1,1):
 for i in range(100):
  x=side*rng.uniform(.030,.063)
  z=1.627+rng.uniform(0,.035)+.70*(abs(x)-.030)
  tx=x*rng.uniform(.67,.92);tz=z-rng.uniform(.016,.031)
  beard_card(x,z,tx,max(1.607,tz),rng.uniform(.003,.008),rng.choices([0,1,2],[.43,.43,.14])[0],rng.uniform(.0022,.0050))
 for i in range(46):
  x=side*rng.uniform(.059,.071);z=rng.uniform(1.666,1.735)
  beard_card(x,z,x-side*rng.uniform(.005,.012),z-rng.uniform(.010,.030),rng.uniform(.0025,.006),rng.choice([0,1,1,2]),rng.uniform(.0018,.0034))
for i in range(140):
 x=rng.uniform(-.035,.035);z=rng.uniform(1.621,1.641)
 tz=1.593+.021*(abs(x)/.035)**.8+rng.uniform(-.003,.009)
 beard_card(x,z,x*rng.uniform(.42,.86),tz,rng.uniform(.005,.013),rng.choices([0,1,2],[.2,.5,.3])[0],rng.uniform(.0020,.0049))
beard=be.finish()
mu=Cards('Character_Beard_Moustache')
for side in (-1,1):
 for i in range(42):
  x=side*rng.uniform(.003,.034);z=rng.uniform(1.672,1.683)
  res=face(x,z)
  if res is None:continue
  p,n=res;path=[];ns=[]
  for j in range(8):
   t=j/7;xx=x+side*(.012+.004*rng.random())*t;zz=z-(.006+.012*clamp(abs(x)/.032))*t-.002*sin(pi*t)
   res=face(xx,zz);p2,n2=res if res is not None else (p,n)
   path.append(p2+n2*(.0015+.0048*sin(pi*t*.76)));ns.append(n2)
  mu.card(path,ns,rng.uniform(.0022,.0041),rng.choice([0,0,1,2]),rng.uniform(-.15,.15))
moustache=mu.finish()
br=Cards('Character_Hair_Brows')
for side in (-1,1):
 for i in range(54):
  x=side*rng.uniform(.016,.057)
  arch=1.749+.005*exp(-((abs(x)-.036)/.020)**2)
  z=arch+rng.uniform(-.0024,.0027)
  p,n=face(x,z);path=[];ns=[]
  for j in range(7):
   t=j/6;xx=x+side*(.005+.004*rng.random())*t;zz=z+.0028*sin(pi*t)-.0015*t
   q,nn=face(xx,zz);path.append(q+nn*(.0009+.0018*sin(pi*t)));ns.append(nn)
  br.card(path,ns,rng.uniform(.0013,.0023),rng.choices([0,1,3],[.17,.25,.58])[0],rng.uniform(-.2,.2))
brows=br.finish()
objects=[hair,beard,moustache,brows]
report={'source':src.name,'rig':rig.name,'bones':len(rig.data.bones),'objects':{o.name:{'vertices':len(o.data.vertices),'faces':len(o.data.polygons),'card_count':o['card_count'],'bone':'head','bounds':[[min(v.co[i]for v in o.data.vertices)for i in range(3)],[max(v.co[i]for v in o.data.vertices)for i in range(3)]]}for o in objects},'maps':[m.name for m in mats]}
(root/'hair-manifest-v2.json').write_text(json.dumps(report,indent=2))
bpy.ops.wm.save_as_mainfile(filepath=str(root/'hair-v2.blend'))
bpy.ops.object.select_all(action='DESELECT');rig.select_set(True)
for o in objects:o.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=str(root/'hair-v2.glb'),use_selection=True,export_format='GLB',export_animations=False,export_yup=True)
# actual Blender studio inspection from every angle of the face and hair layers.
scene.world=bpy.data.worlds.new('Head portrait studio');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.17,.20,.25,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.46
def area(name,loc,power,size,color):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=color;o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,-.04,1.70))-o.location).to_track_quat('-Z','Y').to_euler()
area('Head Key',(-1.7,-2.5,2.8),340,2.4,(1,.91,.83));area('Head Fill',(1.4,-1.3,2.04),120,1.8,(.78,.87,1));area('Head Rim',(1.0,1.7,2.4),250,1.6,(1,.87,.76))
cd=bpy.data.cameras.new('Head camera');cd.type='ORTHO';c=bpy.data.objects.new('Head camera',cd);scene.collection.objects.link(c);scene.camera=c
scene.render.engine='CYCLES';scene.cycles.samples=20;scene.cycles.use_denoising=False;scene.render.resolution_x=640;scene.render.resolution_y=700;scene.render.resolution_percentage=100;scene.view_settings.view_transform='AgX';scene.render.image_settings.file_format='PNG';scene.cycles.transparent_max_bounces=24
def render(name,loc,target=(0,-.04,1.72),scale=.50,px=(560,640)):
 c.location=loc;c.rotation_euler=(Vector(target)-c.location).to_track_quat('-Z','Y').to_euler();cd.ortho_scale=scale;scene.render.resolution_x=px[0];scene.render.resolution_y=px[1];scene.render.filepath=str(root/('v2-'+name+'.png'));bpy.ops.render.render(write_still=True)
render('front',(0,-3,1.72));render('hero',(2,-3,1.86));render('side',(3,0,1.72));render('back',(0,3,1.72))
def rotate(name,axis,deg):
 b=rig.pose.bones[name];loc=b.bone.matrix_local.to_quaternion().inverted()@Vector(axis);b.rotation_mode='QUATERNION';b.rotation_quaternion=Quaternion(loc,math.radians(deg))
rotate('head',(0,0,1),28);rotate('neck_01',(1,0,0),-10);bpy.context.view_layer.update();render('pose-turn',(2,-3,1.86))
