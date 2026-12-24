import bpy,bmesh,math,numpy as np,json,pathlib
from mathutils import Vector, Matrix,Quaternion
from mathutils.bvhtree import BVHTree
from math import sin,cos,pi,sqrt,exp
root=pathlib.Path(__file__).resolve().parent
src=root.parent/'marshal-body-v7-assembly/marshal-clothed-v1.blend'
bpy.ops.wm.open_mainfile(filepath=str(src),load_ui=False,use_scripts=False)
scene=bpy.context.scene;rig=next(o for o in scene.objects if o.type=='ARMATURE')
tunic=bpy.data.objects['Garment_Tunic'];tunic.hide_set(False);tunic.hide_render=False
for o in scene.objects:
 if o.name=='Body_Inspection':o.hide_render=True;o.hide_set(True)
 elif o.type=='MESH':o.hide_render=False;o.hide_set(False)
bpy.context.view_layer.update()
verts=[v.co.copy() for v in tunic.data.vertices]
def mkbvh(pred):
 fs=[tuple(p.vertices) for p in tunic.data.polygons if pred(p.center)]
 return BVHTree.FromPolygons(verts,fs)
torso=mkbvh(lambda p:abs(p.x)<.245 and p.z>1.10)
arms={s:mkbvh(lambda p,s=s:s*p.x>.150 and p.z<1.55 and p.z>.96) for s in (-1,1)}
armor=[]
def material(name,c,metal,rough,base=None,norm=None,rgh=None):
 m=bpy.data.materials.new(name);m.diffuse_color=(*c,1);m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;bs=n.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*c,1);bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough
 assets=root.parent/'marshal-lab/authoring-source/body-assets'
 def tex(file,cs):
  i=bpy.data.images.load(str(assets/file),check_existing=True);i.colorspace_settings.name=cs;i.pack();t=n.new('ShaderNodeTexImage');t.image=i;return t
 if base:l.new(tex(base,'sRGB').outputs['Color'],bs.inputs['Base Color'])
 if norm:
  t=tex(norm,'Non-Color');nm=n.new('ShaderNodeNormalMap');nm.inputs['Strength'].default_value=.33;l.new(t.outputs['Color'],nm.inputs['Color']);l.new(nm.outputs['Normal'],bs.inputs['Normal'])
 if rgh:l.new(tex(rgh,'Non-Color').outputs['Color'],bs.inputs['Roughness'])
 return m
steel=material('Upper armor aged dark steel',(.055,.066,.075),.72,.55,'obsidian_color.jpg','armor_normal.jpg',None)
bronze=material('Upper armor burnished old bronze',(.15,.075,.030),.76,.54,None,None,'bronze_rough.jpg')
inner=material('Upper armor edge shadow',(.026,.030,.034),.62,.54)
engrave=material('Upper armor restrained gilt engraving',(.22,.105,.045),.78,.48,None,None,'gold_rough.jpg')
oxblood=material('Upper armor oxblood leather strap',(.072,.018,.015),.04,.82,'red_color.jpg',None,'leather_rough.jpg')
def clamp(x):return max(0,min(1,x))
def smooth(x):x=clamp(x);return x*x*(3-2*x)
def interpolate(z,arr):
 for (z0,v0),(z1,v1) in zip(arr,arr[1:]):
  if z<=z1:return v0+(v1-v0)*clamp((z-z0)/(z1-z0))
 return arr[-1][1]
def form(name,fn,bone,nu=48,nv=22,thickness=.0048,trim=True,mat=steel):
 # Closed formed sheet shell from fitted parametric outer face + authentic layered thickness.
 ps=[];ds=[];uv=[];fs=[];mi=[]
 for j in range(nv+1):
  v=j/nv
  for i in range(nu+1):
   u=i/nu;p,d=fn(u,v);ps.append(p);ds.append(d.normalized());uv.append((u*2.0,v*1.5))
 N=len(ps);ps.extend([p-d*thickness for p,d in zip(ps[:],ds)]);uv.extend(uv[:])
 for j in range(nv):
  for i in range(nu):
   a=j*(nu+1)+i;b=a+1;c=b+nu+1;d=c-1
   fs.append((a,b,c,d));mi.append(1 if trim and (i in (0,nu-1) or j in (0,nv-1)) else 0)
   fs.append((d+N,c+N,b+N,a+N));mi.append(2)
 border=[*range(nu+1),*(j*(nu+1)+nu for j in range(1,nv+1)),*(nv*(nu+1)+i for i in range(nu-1,-1,-1)),*(j*(nu+1) for j in range(nv-1,0,-1))]
 for i,a in enumerate(border):
  b=border[(i+1)%len(border)];fs.append((b,a,a+N,b+N));mi.append(1 if trim else 2)
 me=bpy.data.meshes.new(name+' formed shell');me.from_pydata(ps,[],fs);me.update();o=bpy.data.objects.new(name,me);scene.collection.objects.link(o)
 o.parent=rig;o.matrix_parent_inverse=Matrix.Identity(4);o.matrix_basis=Matrix.Identity(4)
 for m in (mat,bronze,inner):me.materials.append(m)
 for p,m in zip(me.polygons,mi):p.material_index=m;p.use_smooth=(m!=2)
 uvl=me.uv_layers.new(name='PlateUV')
 for l in me.loops:uvl.data[l.index].uv=uv[l.vertex_index]
 bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free();me.update()
 g=o.vertex_groups.new(name=bone);g.add(list(range(len(ps))),1,'REPLACE')
 mod=o.modifiers.new('Canonical B2 joint','ARMATURE');mod.object=rig
 o['attachment_bone']=bone;o['plate_thickness_mm']=thickness*1000;o['assembly_module']='armor';armor.append(o)
 return o
def line(name,fn,points,bone,width=.0023,mat=engrave):
 # Narrow actual raised/engraved inlay with surface projection and minimal thickness.
 cs=[]
 for i,(u,v) in enumerate(points):
  p,n=fn(u,v);cs.append((p+n.normalized()*.0007,n))
 verts=[];faces=[]
 for i,(p,n) in enumerate(cs):
  a=cs[max(0,i-1)][0];b=cs[min(len(cs)-1,i+1)][0];d=(b-a)
  side=n.cross(d).normalized() if d.length>1e-7 else Vector((1,0,0))
  verts.extend((p-side*width/2,p+side*width/2))
 for i in range(len(cs)-1):faces.append((2*i,2*i+1,2*i+3,2*i+2))
 me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update();o=bpy.data.objects.new(name,me);scene.collection.objects.link(o);o.parent=rig;o.matrix_parent_inverse=Matrix.Identity(4);o.matrix_basis=Matrix.Identity(4)
 me.materials.append(mat);uv=me.uv_layers.new(name='LineUV')
 for l in me.loops:uv.data[l.index].uv=(l.vertex_index%2,l.vertex_index//2/max(1,len(cs)-1))
 g=o.vertex_groups.new(name=bone);g.add(list(range(len(verts))),1,'REPLACE');m=o.modifiers.new('Canonical B2 joint','ARMATURE');m.object=rig;o['attachment_bone']=bone;o['assembly_module']='armor';armor.append(o)
 return o
xs=[(1.10,.183),(1.18,.178),(1.25,.195),(1.32,.205),(1.40,.213),(1.47,.206),(1.52,.187),(1.56,.153),(1.61,.083)]
fronts=[(1.10,.186),(1.18,.185),(1.24,.196),(1.30,.190),(1.36,.184),(1.42,.163),(1.48,.139),(1.52,.119),(1.57,.109),(1.61,.102)]
backs=[(1.10,.105),(1.18,.108),(1.24,.120),(1.30,.137),(1.36,.148),(1.42,.154),(1.48,.146),(1.52,.131),(1.56,.107),(1.61,.085)]
def cast_radius(bvh,c,d,fallback):
 loc,n,i,dist=bvh.ray_cast(c+d*.65,-d,.8)
 if loc is not None:
  radial=(loc-c).dot(d)
  if radial>0:return max(fallback,radial+.014)
 return fallback
def torsofn(front,lo,hi,span,offset=0,chest=False):
 sign=-1 if front else 1
 def fn(u,v):
  t=(2*u-1)*span;zlo=lo+(.065*abs(sin(t))**1.4 if chest else .021*abs(sin(t))**1.25)
  zhi=hi-(.072*abs(sin(t))**3 if chest else .009*sin(t)**2)
  z= zlo+(zhi-zlo)*v
  c=Vector((0,0,z));d=Vector((sin(t),sign*cos(t),0))
  w=interpolate(z,xs);depth=interpolate(z,fronts if front else backs)
  # Forged torso envelope: cross section interpolated from actual clothed anatomical slices.
  if chest:
   # Solid forged broad shell, rather than recapitulating each pectoral indentation.
   w+=.012;depth+=.018 if front else .026
   r=(abs(sin(t)/w)**3.0+abs(cos(t)/depth)**3.0)**(-1/3.0)
  else:r=1/sqrt((sin(t)/w)**2+(cos(t)/depth)**2)
  r=cast_radius(torso,c,d,r)+.004+offset
  if chest and not front:r+=.013*(1-v)**2
  if chest:r+=.012*smooth((abs(t)-.83)/.3)
  if chest:
   # Continuous forged ridge and modest convexity, no separate pectoral shells.
   r+=.013*exp(-(t/.27)**2)*sin(pi*v)**.65+.005*sin(pi*u)*sin(pi*v)
  return c+d*r,d
 return fn
chest=torsofn(True,1.198,1.505,1.13,.012,True)
back=torsofn(False,1.218,1.505,1.03,.018,True)
form('Armor_Torso_Breastplate',chest,'spine_03')
form('Armor_Torso_Backplate',back,'spine_03')
# Collar fitted over tall fabric neckline, only pleasant side and front/back open arcs.
def collarf(front):
 sign=-1 if front else 1
 def fn(u,v):
  t=(u*2-1)*1.54;z=1.51+.074*v+.008*abs(sin(t));c=Vector((0,-.008,z));d=Vector((sin(t),sign*cos(t),0));w=.113-.035*v;dep=.097-.006*v
  r=1/sqrt((sin(t)/w)**2+(cos(t)/dep)**2)
  # Keep front of upper collar seated above shirt, avoid neck compression.
  r=cast_radius(torso,c,d,r)+.018+(.007*sin(pi*v))
  return c+d*r,d
 return fn
for name,front in [('Front',True),('Back',False)]:
 form('Armor_Torso_Gorget_'+name,collarf(front),'spine_03',nu=44,nv=14,thickness=.0038)
# overlapping graduated fauld plates articulate on spine_01/02
for i,(lo,hi,bone) in enumerate([(1.156,1.229,'spine_02'),(1.095,1.176,'spine_01')]):
 for f in (True,False):
  fn=torsofn(f,lo,hi,1.30,.016+i*.004)
  form('Armor_Torso_Fauld_'+('F' if f else 'B')+'_'+str(i),fn,bone,nu=42,nv=12,thickness=.0042)
# Two narrow raised chevron rows formed from the same shell contour.
for j in range(2):
 def chevron(u,v,j=j):
  uu=.06+.88*u
  vv=.22+j*.20 + .18*abs(2*u-1)**1.3 + .070*v
  p,n=chest(uu,vv);return p+n*.0045,n
 form('Armor_Torso_RaisedChevron_'+str(j+1),chevron,'spine_03',nu=58,nv=8,thickness=.0027,trim=False)
 line('Armor_Torso_ChevronEtch_'+str(j+1),chevron,[(t,.84)for t in np.linspace(.01,.99,55)],'spine_03',.0015)
# Sash fitted directly on the formed breast surface, with cloth thickness and stitched dark edge.
def sashfn(u,v):
 uu=.74-.48*v+(u-.5)*.14
 vv=.035+.93*v
 p,n=chest(uu,vv);return p+n*(.012+.002*sin(pi*u)),n
form('Armor_Torso_Sash_Main',sashfn,'spine_03',nu=12,nv=32,thickness=.003,trim=False,mat=oxblood)
# Additional small cloth tail tucked across fauld and belt, articulated on torso joint.
lowfn=torsofn(True,1.095,1.229,1.30,.020)
def sashtail(u,v):
 uu=.78-.07*v+(u-.5)*.12
 p,n=lowfn(uu,v);return p+n*.008,n
# A shorter visible extension stops at the belt line.
form('Armor_Torso_Sash_Tail',sashtail,'spine_02',nu=10,nv=18,thickness=.0028,trim=False,mat=oxblood)
for side in (-1,1):
 line('Armor_Torso_Sash_Stitch_'+str(side),sashfn,[(.08 if side==-1 else .92,t)for t in np.linspace(.03,.97,33)],'spine_03',.0014)
# small heraldic seal centered on sash, subtle rather than a large floating shape
line('Armor_Torso_Sash_ArchivistSeal',sashfn,[(.5+.25*cos(t),.54+.07*sin(t))for t in np.linspace(0,2*pi,35)],'spine_03',.0016)
for j in range(4):
 a=j*pi/2
 line('Armor_Torso_Sash_SealRay_'+str(j),sashfn,[(.5+.21*cos(a)*t,.54+.06*sin(a)*t)for t in np.linspace(.25,1,9)],'spine_03',.0015)
# axial inlay + branching subtle glyphs on breastplate.
line('Armor_Torso_AxialInlay',chest,[(.5,.12+i*.76/30)for i in range(31)],'spine_03',.002)
for side in (-1,1):
 line('Armor_Torso_SweepInlay_'+str(side),chest,[(.5+side*(.03+.36*t),.18+.52*t+.12*sin(pi*t)) for t in np.linspace(0,1,40)],'spine_03',.0013)
 line('Armor_Torso_UpperInlay_'+str(side),chest,[(.5+side*.37*t,.87-.10*sin(pi*t)) for t in np.linspace(0,1,35)],'spine_03',.0016)
# original abstract sun seal at sternum, not replicated trademark.
for side in (-1,1):
 for j in range(3):
  ang=(j-1)*.38
  line('Armor_Torso_SealWing_'+str(side)+'_'+str(j),chest,[(.5+side*(.055+.077*t),.67+.045*j-.085*t+.026*sin(pi*t)) for t in np.linspace(0,1,22)],'spine_03',.0016)
line('Armor_Torso_SunDisc',chest,[(.5+.048*cos(t),.68+.067*sin(t))for t in np.linspace(0,2*pi,42)],'spine_03',.0014)
# fitted sleeve shell using actual arm coordinates and surface-ray radii
def armfn(side,bone,t_lo,t_hi,span,kind,off):
 b=rig.data.bones[bone];head=b.head_local;axis=(b.tail_local-head).normalized()
 out=Vector((side,0,0));out=(out-axis*out.dot(axis)).normalized();forward=Vector((0,-1,0));forward=(forward-axis*forward.dot(axis)-out*forward.dot(out)).normalized()
 def fn(u,v):
  a=(u*2-1)*span
  # scalloped lower and diagonal contours distinguish shaped lames from bands.
  t=t_lo+(t_hi-t_lo)*v
  t+=.011*sin(pi*v)*(cos(a)-.5)
  if kind=='cap':t-=.015*(1-v)*cos(a)**2
  if kind in ('cap','lame'):t+=.015*v**3*cos(a)**4
  if kind=='bracer':t+=.010*(1-v)*cos(a)**2-.010*v*cos(a)**2
  c=head+axis*t
  d=(out*cos(a)+forward*sin(a)).normalized()
  if kind=='cap':base=.078+.024*sin(pi*(.18+.70*v))+.006*cos(a)
  elif kind=='lame':base=.080-.012*v+.007*cos(a)
  elif kind=='elbow':base=.065+.010*sin(pi*v)+.002*cos(a)
  else:base=.055-.017*v+.007*cos(a)
  if kind=='cap' and t<-.035:r=base+off
  else:r=cast_radius(arms[side],c,d,base)+off
  # clamp source ray to avoid catching torso or remote shoulder face.
  r=min(r,base+.025+off)
  if kind=='bracer':r+=.010*cos(a)**8*sin(pi*v)
  return c+d*r,d
 return fn
for s in (1,-1):
 L='L'if s==1 else'R';bone='upperarm_'+L.lower();lower='lowerarm_'+L.lower()
 cap=armfn(s,bone,-.008,.084,1.58,'cap',.010)
 form('Armor_Shoulders_Cap_'+L,cap,bone,nu=44,nv=20,thickness=.0055)
 for k,(lo,hi) in enumerate([(.070,.135),(.123,.181)]):
  fn=armfn(s,bone,lo,hi,1.59,'lame',.018-k*.003)
  form('Armor_Shoulders_Lame_'+L+'_'+str(k+1),fn,bone,nu=42,nv=14,thickness=.0045)
 # Embossed feather-like sigil from plate surface; no detached objects.
 for j in range(3):
  for a in (-1,1):
   line('Armor_Shoulders_Feather_'+L+'_'+str(j)+'_'+str(a),cap,[(.5+a*(.03+.12*t+.028*j),.38+.10*j+.22*t)for t in np.linspace(0,1,24)],bone,.0019)
 line('Armor_Shoulders_CentralSeal_'+L,cap,[(.5+.055*cos(t),.42+.11*sin(t))for t in np.linspace(0,2*pi,40)],bone,.0018)
 # Elbow guard terminates lowerarm before joint to avoid catching upper arm. Bracer ends 45mm proximal wrist.
 elbow=armfn(s,lower,.015,.062,1.57,'elbow',.025)
 form('Armor_Arms_Couter_'+L,elbow,lower,nu=36,nv=16,thickness=.0045)
 length=rig.data.bones[lower].length
 bracer=armfn(s,lower,.065,length-.045,1.72,'bracer',.013)
 form('Armor_Arms_Vambrace_'+L,bracer,lower,nu=42,nv=25,thickness=.0042)
 line('Armor_Arms_Ridge_'+L,bracer,[(.5,.1+.8*t)for t in np.linspace(0,1,35)],lower,.002)
 for a in (-1,1):
  line('Armor_Arms_Taper_'+L+'_'+str(a),bracer,[(.50+a*(.04+.20*sin(pi*t)),.1+.80*t)for t in np.linspace(0,1,38)],lower,.0018)
# Mark exact canonical binding, mesh-only module list.
report={'source':str(src.name),'rig':rig.name,'rest_bones':len(rig.data.bones),'objects':{o.name:{'vertices':len(o.data.vertices),'faces':len(o.data.polygons),'bone':o['attachment_bone'],'thickness_mm':o.get('plate_thickness_mm',0)} for o in armor}}
(root/'upper-manifest-v2.json').write_text(json.dumps(report,indent=2))
bpy.ops.wm.save_as_mainfile(filepath=str(root/'upper-v2.blend'))
# GLB includes only new armor meshes and exact shared rig; assembly retained in .blend.
bpy.ops.object.select_all(action='DESELECT')
rig.select_set(True)
for o in armor:o.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=str(root/'upper-v2.glb'),use_selection=True,export_format='GLB',export_animations=False,export_yup=True)
# visual proof with original assembly and real pose deformation
scene.world=bpy.data.worlds.new('Slate studio');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.22,.25,.31,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.47
def area(name,loc,power,size,color):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=color;o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,0,1.2))-o.location).to_track_quat('-Z','Y').to_euler()
area('Key',(-3,-4,4),620,4,(1,.91,.82));area('Fill',(3,-1,2),300,3,(.78,.87,1));area('Rim',(1,2,3),420,2,(1,.87,.75))
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.008));plane=bpy.context.object;m=bpy.data.materials.new('Studio floor');m.diffuse_color=(.045,.05,.058,1);plane.data.materials.append(m)
cd=bpy.data.cameras.new('camera');cd.type='ORTHO';c=bpy.data.objects.new('camera',cd);scene.collection.objects.link(c);scene.camera=c
scene.render.engine='CYCLES';scene.cycles.samples=12;scene.cycles.use_denoising=False;scene.render.resolution_x=520;scene.render.resolution_y=720;scene.render.resolution_percentage=100;scene.view_settings.view_transform='AgX';scene.render.image_settings.file_format='PNG'
def render(name,loc,target=(0,0,.93),scale=2.12,px=(520,720)):
 c.location=loc;c.rotation_euler=(Vector(target)-c.location).to_track_quat('-Z','Y').to_euler();cd.ortho_scale=scale;scene.render.resolution_x=px[0];scene.render.resolution_y=px[1];scene.render.filepath=str(root/('v2-'+name+'.png'));bpy.ops.render.render(write_still=True)
def reset():
 for b in rig.pose.bones:b.matrix_basis=Matrix.Identity(4)
 bpy.context.view_layer.update()
def rotate(name,axis,deg):
 b=rig.pose.bones[name];loc=b.bone.matrix_local.to_quaternion().inverted()@Vector(axis);b.rotation_mode='QUATERNION';b.rotation_quaternion=Quaternion(loc,math.radians(deg))
render('front',(0,-5,.93));render('hero',(3,-5,1.55));render('side',(5,0,.93));render('detail',(2,-5,1.55),(0,0,1.30),.90,(600,640))
reset()
for name,axis,deg in [('upperarm_l',(0,1,0),-12),('upperarm_r',(0,1,0),12),('lowerarm_l',(1,0,0),-65),('lowerarm_r',(1,0,0),-45),('spine_02',(0,0,1),8)]:rotate(name,axis,deg)
bpy.context.view_layer.update();render('pose-guard',(3,-5,1.55))
reset()
for name,axis,deg in [('thigh_l',(1,0,0),-20),('calf_l',(1,0,0),25),('thigh_r',(1,0,0),15),('calf_r',(1,0,0),10),('upperarm_l',(1,0,0),15),('upperarm_r',(1,0,0),-15)]:rotate(name,axis,deg)
bpy.context.view_layer.update();render('pose-stride',(3,-5,1.55))
