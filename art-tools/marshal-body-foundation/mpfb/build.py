"""Marshal continuous skin foundation. Real source topology, original weights and UVs.
No armor, no change to the game. Source gear and facial design intentionally omitted.
"""
import bpy, math, json, gzip, pathlib, collections, os, numpy as np
from mathutils import Vector, Quaternion
from mathutils.bvhtree import BVHTree
P=pathlib.Path(__file__).resolve().parent; R=pathlib.Path(os.environ.get('MARSHAL_SOURCE_DIR',str(P.parent/'source-assets'))); BASE=R/'base.obj'
bpy.ops.wm.read_factory_settings(use_empty=True)
rigdesc=json.loads((R/'rig.game_engine.json').read_text()); weights=json.loads((R/'weights.game_engine.json').read_text())['weights']
raw=[];uvs=[];faces=[];groups=collections.defaultdict(set);group=None
for line in BASE.read_text().splitlines():
 t=line.split()
 if not t:continue
 if t[0]=='v':raw.append(Vector(tuple(map(float,t[1:4]))))
 elif t[0]=='vt':uvs.append(tuple(map(float,t[1:3])))
 elif t[0]=='g':group=t[1]
 elif t[0]=='f':
  face=[tuple(int(x)-1 if x else -1 for x in p.split('/')) for p in t[1:]]
  groups[group].update(x[0] for x in face)
  if group=='body':faces.append(face)
morphs={'caucasian-male-old.target.gz':1.,'universal-male-old-maxmuscle-averageweight.target.gz':.45,'universal-male-old-averagemuscle-minweight.target.gz':.25}
for filename,strength in morphs.items():
 for line in gzip.open(R/filename,'rt'):
  i,x,y,z=line.split();raw[int(i)]+=strength*Vector((float(x),float(y),float(z)))
used=sorted(groups['body']); remap={i:n for n,i in enumerate(used)}
floor=min(raw[i].y for i in used)
zmax=max(raw[i].y for i in used)
# Full-body transform also applied to every rig helper (no disconnected replacements).
def smoothstep(t):t=max(0,min(1,t));return t*t*(3.-2.*t)
def gauss(v,c,s):return math.exp(-((v-c)/s)**2)
def base(v):return Vector((v.x,-v.z,v.y-floor))*.1
def sculpt(v):
 x,y,z=base(v)
 # Natural leg length and slight shoulder width taper. Keep shoulders/clavicles connected.
 # Z piecewise stretch 4% lower half; head stays same size while stature rises.
 z+=0.032*smoothstep(z/.92)
 x*=1+0.042*gauss(z,1.35,.23)-.024*gauss(z,1.04,.12)
 # Gradually reduce the convex lower pec contribution rather than enlarging
 # the shoulders. Across the anterior chest sit the muscles on the ribcage.
 chest=gauss(z,1.28,.085)*gauss(abs(x),.089,.064)*smoothstep((-y-.058)/.045)
 if z<1.43:y+=.021*chest
 
 # Lean aged face: tiny cheek sculpt, no primitive head. Coordinates are original
 # 1.72m source body world. Work only face skin, and do not move eyes/rig helper independently.
 # Smooth restrained facial profile, preserving eyelids/lips/ears and continuous topology.
 side=abs(x)
 if z>1.52 and y<-.05:
  cheek=gauss(z,1.598,.019)*gauss(side,.049,.019)*gauss(y,-.087,.035)
  hollow=gauss(z,1.568,.023)*gauss(side,.046,.022)*gauss(y,-.095,.03)
  brow=gauss(z,1.638,.012)*gauss(side,.032,.030)*gauss(y,-.103,.035)
  y+=-.002*cheek+.003*hollow-.0015*brow
 return Vector((x,y,z))
# target stature 1.9m: single uniform scale AFTER source shape proportions
height=max(sculpt(raw[i]).z for i in used); scale=1.90/height
def conv(v):return sculpt(v)*scale
def endpoint(d):
 ids=groups[d['cube_name']] if d['strategy']=='CUBE' else d['vertex_indices']
 return sum((conv(raw[i]) for i in ids),Vector())/len(ids)
arm=bpy.data.armatures.new('Marshal53'); rig=bpy.data.objects.new('Marshal53',arm);bpy.context.collection.objects.link(rig);bpy.context.view_layer.objects.active=rig;rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
for n,d in rigdesc.items():
 b=arm.edit_bones.new(n);b.head=endpoint(d['head']);b.tail=endpoint(d['tail']);b.roll=d['roll'];b.use_deform=(n!='Root')
for n,d in rigdesc.items():
 if d['parent']:
  b=arm.edit_bones[n];b.parent=arm.edit_bones[d['parent']];b.use_connect=d['use_connect']
bpy.ops.object.mode_set(mode='OBJECT')
mesh=bpy.data.meshes.new('AnatomicalSurface');mesh.from_pydata([conv(raw[i]) for i in used],[],[[remap[x[0]] for x in f] for f in faces]);mesh.update()
# Remove the source old-target intersection inside the enclosed cheek/lip
# cavity only. The visible exterior face is intentionally unaffected.
mesh.update()
for v in mesh.vertices:
 x,y,z=v.co
 if .011<abs(x)<.038 and -.165<y<-.126 and 1.704<z<1.75 and v.normal.y>.42:
  fac=smoothstep((v.normal.y-.42)/.28)*gauss(z,1.723,.022)*gauss(abs(x),.021,.018)
  v.co.y+=.006*fac
mesh.update()
# Remove the exaggerated paired lower-pec fold left by the old-age macro.
# Model the anterior thorax as a gently curved plane, blending into the 
# sternum, shoulder and ribcage without changing limb topology or endpoints.
def chest_basis(x,z):
 u=x/.17;v=(z-1.41)/.10
 return [1,u*u,u**4,v,v*v,v**3,u*u*v,u*u*v*v]
fit=[v for v in mesh.vertices if abs(v.co.x)<.165 and 1.29<v.co.z<1.53 and v.co.y<-.06 and v.normal.y<-.4]
A=np.asarray([chest_basis(v.co.x,v.co.z) for v in fit]);Y=np.asarray([v.co.y for v in fit]);coef=np.linalg.lstsq(A,Y,rcond=None)[0]
for v in mesh.vertices:
 x,y,z=v.co
 if abs(x)<.17 and 1.29<z<1.53 and y<-.058:
  weight=smoothstep((.17-abs(x))/.035)*smoothstep((z-1.29)/.06)*smoothstep((1.53-z)/.055)*smoothstep((-y-.058)/.045)
  target=float(np.dot(chest_basis(x,z),coef))
  v.co.y+=.96*weight*max(-.024,min(.024,target-y))
mesh.update()
uv=mesh.uv_layers.new(name='UVMap')
for poly,f in zip(mesh.polygons,faces):
 poly.use_smooth=True
 for li,x in zip(poly.loop_indices,f):
  if len(x)>1 and x[1]>=0:uv.data[li].uv=uvs[x[1]]
body=bpy.data.objects.new('Marshal_ContinuousBody',mesh);bpy.context.collection.objects.link(body)
def mat_plain(name,col,rough):
 m=bpy.data.materials.new(name);m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*col,1);bs.inputs['Roughness'].default_value=rough;m.diffuse_color=(*col,1);return m
skin=mat_plain('Aged skin + charcoal inspection UV',(.48,.31,.23),.95)
skin.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=.18
tex=skin.node_tree.nodes.new('ShaderNodeTexImage');tex.image=bpy.data.images.load(str(R/'old_eurasian_male_diffuse.png'));tex.image.colorspace_settings.name='sRGB'; skin.node_tree.links.new(tex.outputs['Color'],skin.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
cloth=mat_plain('Charcoal opaque inspection base',(.085,.093,.10),.92)
cloth2=mat_plain('Charcoal neckline and cuff seam',(.047,.052,.057),.90)
for m in [skin,cloth,cloth2]:mesh.materials.append(m)
acc=collections.defaultdict(list)
for name,ws in weights.items():
 for i,w in ws:
  if i in remap and w>0:acc[remap[i]].append((name,float(w)))
for name in weights:body.vertex_groups.new(name=name)
for vi,items in acc.items():
 vals=sorted(items,key=lambda q:-q[1])[:4];s=sum(w for _,w in vals)
 for n,w in vals:body.vertex_groups[n].add([vi],w/s,'REPLACE')
assert len(acc)==len(used)
# Rasterized original UV mask for intentional collar and cuff transitions.
# This is a visual inspection layer, not an independent garment shell.
# Use barycentric interpolants, not polygon material selection, to remove jagged edges.
mesh.calc_loop_triangles()
N=2048
mask=np.zeros((N,N),dtype=np.float32)
points=np.zeros((len(mesh.vertices),),dtype=np.float32)
for v in mesh.vertices:
 x,y,z=v.co/scale
 # A close round neckline, narrow and purposeful (no bare shoulder skin).
 neck=1.515-.010*gauss(y,-.075,.075)
 neckamount=smoothstep((z-neck+.002)/.004)
 # Hand mask follows wrist across all articulated fingers but keeps forearms covered.
 h=sum(w for n,w in acc[v.index] if n.startswith(('hand','thumb','index','middle','ring','pinky')))
 handamount=smoothstep((h-.32)/.30)
 points[v.index]=handamount
for tr in mesh.loop_triangles:
 loc=np.asarray([tuple(uv.data[k].uv) for k in tr.loops],dtype=np.float32)*N-.5
 vals=np.asarray([points[k] for k in tr.vertices],dtype=np.float32)
 xa=max(0,int(np.floor(loc[:,0].min())));xb=min(N-1,int(np.ceil(loc[:,0].max())))
 ya=max(0,int(np.floor(loc[:,1].min())));yb=min(N-1,int(np.ceil(loc[:,1].max())))
 if xa>xb or ya>yb:continue
 yy,xx=np.mgrid[ya:yb+1,xa:xb+1]
 va,vb,vc=loc; e0=vb-va;e1=vc-va
 den=e0[0]*e1[1]-e0[1]*e1[0]
 if abs(den)<1e-7:continue
 s0=((xx-va[0])*e1[1]-(yy-va[1])*e1[0])/den
 t0=(e0[0]*(yy-va[1])-e0[1]*(xx-va[0]))/den
 valid=(s0>=-.04)&(t0>=-.04)&(s0+t0<=1.04)
 value=np.clip(vals[0]+s0*(vals[1]-vals[0])+t0*(vals[2]-vals[0]),0,1)
 pos=np.asarray([tuple(mesh.vertices[k].co/scale) for k in tr.vertices],dtype=np.float32)
 if max(pos[:,2])>1.495:
  yy0=pos[0,1]+s0*(pos[1,1]-pos[0,1])+t0*(pos[2,1]-pos[0,1])
  zz0=pos[0,2]+s0*(pos[1,2]-pos[0,2])+t0*(pos[2,2]-pos[0,2])
  neckline=1.515-.010*np.exp(-((yy0+.075)/.075)**2)
  neckfac=np.clip((zz0-neckline+.001)/.002,0,1)
  value=np.maximum(value,neckfac*neckfac*(3-2*neckfac))
 old=mask[ya:yb+1,xa:xb+1];old[valid]=np.maximum(old[valid],value[valid])
# Subpixel UV seam bleed, keeping a smooth and antialiased edge.
for repeat in range(2):mask=np.maximum.reduce((mask,np.roll(mask,1,0),np.roll(mask,-1,0),np.roll(mask,1,1),np.roll(mask,-1,1)))
src=tex.image
pixels=np.empty(N*N*4,np.float32);src.pixels.foreach_get(pixels);pixels=pixels.reshape(N,N,4)
# Blender image pixel buffer linear; a quiet neutral textile swatch.
weave=.003*np.sin(np.indices((N,N))[0]*1.8)*np.sin(np.indices((N,N))[1]*1.8)
clothbase=np.array([.050,.056,.062],np.float32)[None,None,:]+weave[:,:,None]
pixels[:,:,:3]=pixels[:,:,:3]*mask[:,:,None]+clothbase*(1-mask[:,:,None]);pixels[:,:,3]=1
img=bpy.data.images.new('Marshal inspection skin and charcoal UV atlas',width=N,height=N,alpha=False,float_buffer=False)
img.colorspace_settings.name='sRGB';img.pixels.foreach_set(pixels.ravel());img.filepath_raw=str(P/'inspection-atlas.png');img.file_format='PNG';img.save()
tex.image=img
for poly in mesh.polygons:poly.material_index=0
mod=body.modifiers.new('Skinned53','ARMATURE');mod.object=rig;mod.use_deform_preserve_volume=False;body.parent=rig
# Separate genuine source eye meshes fitted barycentrically to same morphed body helpers.
scales=[1.,1.,1.];ev=[];state=False
for line in (R/'public-eye-high-poly.mhclo').read_text().splitlines():
 t=line.split()
 if not t or t[0].startswith('#'):continue
 if t[0] in ('x_scale','y_scale','z_scale'):
  axis='xyz'.index(t[0][0]);scales[axis]=abs(raw[int(t[1])][axis]-raw[int(t[2])][axis])/float(t[3])
 elif t[0]=='verts':state=True
 elif state:
  if len(t)==1:ev.append(conv(raw[int(t[0])]))
  elif len(t)==9:
   ids=list(map(int,t[:3]));ws=list(map(float,t[3:6]));off=Vector([float(x)*s for x,s in zip(t[6:],scales)])
   ev.append(conv(sum((raw[i]*w for i,w in zip(ids,ws)),Vector())+off))
  else:break
eyeuv=[];ef=[]
for line in (R/'public-eye-high-poly.obj').read_text().splitlines():
 if line.startswith('vt '):eyeuv.append(tuple(map(float,line.split()[1:3])))
 elif line.startswith('f '):ef.append([tuple(int(x)-1 for x in v.split('/')[:2]) for v in line.split()[1:]])
eye=bpy.data.meshes.new('MHCLO fitted eyes');eye.from_pydata(ev,[],[[x[0] for x in f] for f in ef]);eye.update()
lay=eye.uv_layers.new(name='UVMap')
for poly,f in zip(eye.polygons,ef):
 poly.use_smooth=True
 for i,x in zip(poly.loop_indices,f):lay.data[i].uv=eyeuv[x[1]]
ey=bpy.data.objects.new('Marshal_FittedEyes',eye);bpy.context.collection.objects.link(ey)
em=mat_plain('Source light brown iris',(.2,.15,.1),.20);et=em.node_tree.nodes.new('ShaderNodeTexImage');et.image=bpy.data.images.load(str(R/'public-eye-brownlight_eye.png'));es=em.node_tree.nodes['Principled BSDF'];em.node_tree.links.new(et.outputs['Color'],es.inputs['Base Color']);em.node_tree.links.new(et.outputs['Alpha'],es.inputs['Alpha']);eye.materials.append(em)
g=ey.vertex_groups.new(name='head');g.add(list(range(len(ev))),1.,'REPLACE')
mod=ey.modifiers.new('Head follows rig','ARMATURE');mod.object=rig;ey.parent=rig
# Source face geometry remains linked, not cut.
# Pose utilities: rotate around world-like armature axes via local quaternion.
def clear():
 for b in rig.pose.bones:b.rotation_mode='QUATERNION';b.rotation_quaternion=Quaternion();b.location=(0,0,0)
 bpy.context.view_layer.update()
def rotate(n,axis,deg):
 b=rig.pose.bones[n];local=b.bone.matrix_local.to_quaternion().inverted()@Vector(axis)
 b.rotation_quaternion=Quaternion(local,math.radians(deg))
 bpy.context.view_layer.update()
def rotate_local(n,axis,deg):rig.pose.bones[n].rotation_quaternion=Quaternion(axis,math.radians(deg));bpy.context.view_layer.update()
# Idle: source arms are flexed A-shape. Lower upperarms toward sides, then deflex elbow.
def idle():
 clear()
 rotate('upperarm_l',(0,1,0),28);rotate('upperarm_r',(0,1,0),-28)
 rotate_local('lowerarm_l',(1,0,0),-35);rotate_local('lowerarm_r',(1,0,0),-35)
def guard():
 clear();rotate('upperarm_l',(1,0,0),-30);rotate('upperarm_r',(1,0,0),-30)
 rotate_local('lowerarm_l',(1,0,0),28);rotate_local('lowerarm_r',(1,0,0),28)
def stride():
 idle();rotate('thigh_l',(1,0,0),22);rotate('thigh_r',(1,0,0),-22);rotate('calf_l',(1,0,0),-15);rotate('calf_r',(1,0,0),-22)
 rotate('upperarm_l',(1,0,0),-18);rotate('upperarm_r',(1,0,0),18)
def crouch():
 idle();rotate('thigh_l',(1,0,0),50);rotate('thigh_r',(1,0,0),50);rotate('calf_l',(1,0,0),-46);rotate('calf_r',(1,0,0),-46)
def raise_arm():
 idle();rotate('upperarm_l',(0,1,0),-35);rotate('upperarm_r',(0,1,0),35)
poses={'Bind':clear,'Relaxed':idle,'Guard':guard,'Stride':stride,'Crouch_stress':crouch,'Raised_arm_stress':raise_arm}
# actual structural diagnostics on evaluated body deformations
mesh.calc_loop_triangles();tris=[tuple(t.vertices) for t in mesh.loop_triangles];adj=[set(t) for t in tris]
def audit():
 bpy.context.view_layer.update();e=body.evaluated_get(bpy.context.evaluated_depsgraph_get())
 v=[x.co.copy() for x in e.data.vertices];tree=BVHTree.FromPolygons(v,tris,all_triangles=True)
 pairs=[(i,j) for i,j in tree.overlap(tree) if i<j and adj[i].isdisjoint(adj[j])]
 region={}
 for i,j in pairs:
  c=sum((v[k] for k in tris[i]),Vector())/3
  region[('head' if c.z>1.7 else 'hand' if c.z>0.75 and abs(c.x)>.28 else 'torso' if c.z>1.0 else 'legs')]=region.get(('head' if c.z>1.7 else 'hand' if c.z>0.75 and abs(c.x)>.28 else 'torso' if c.z>1.0 else 'legs'),0)+1
 angles={}
 for side in ['l','r']:
  for a,b in [(f'upperarm_{side}',f'lowerarm_{side}'),(f'thigh_{side}',f'calf_{side}')]:
   pa,pb=rig.pose.bones[a],rig.pose.bones[b];angles[b]=math.degrees((pa.tail-pa.head).angle(pb.tail-pb.head))
 return {'nonadjacent_self_pairs':len(pairs),'regions':region,'angles_deg':angles,'finite':all(math.isfinite(h) for p in v for h in p),'min_floor':min(p.z for p in v)}
reports={}
pose_quaternions={}
for name,func in poses.items():
 func();reports[name]=audit()
 pose_quaternions[name]={b.name:list(b.rotation_quaternion) for b in rig.pose.bones}
(P/'poses.json').write_text(json.dumps({'order':'w,x,y,z; Blender bone-local rotations','poses':pose_quaternions},indent=2))
clear()
# Save actual authoring file in clean neutral bind then export no model-only fake skin.
scene=bpy.context.scene
# Basic physical lighting, cameras kept in source blender file but not exported.
world=bpy.data.worlds.new('Neutral studio');scene.world=world;world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.16,.19,.23,1);world.node_tree.nodes['Background'].inputs[1].default_value=.5
def area(n,pos,w,size,color):
 d=bpy.data.lights.new(n,'AREA');d.energy=w;d.shape='DISK';d.size=size;d.color=color;o=bpy.data.objects.new(n,d);scene.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector((0,0,1.0))-o.location).to_track_quat('-Z','Y').to_euler()
area('Soft key',(-3,-4,5),600,4.5,(1,.91,.81));area('Fill',(2,-3,2.7),400,3.8,(.81,.89,1));area('Rim',(0,2,4),550,3.5,(.85,.9,1))
floor_mat=mat_plain('Neutral floor',(.036,.041,.047),.75)
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.007));plane=bpy.context.object;plane.name='StudioFloor';plane.data.materials.append(floor_mat)
cam_data=bpy.data.cameras.new('StudioCamera');cam_data.type='ORTHO';cam_data.ortho_scale=2.25
cam=bpy.data.objects.new('StudioCamera',cam_data);scene.collection.objects.link(cam);scene.camera=cam
def camera(pos,aim,ortho):
 cam.location=pos;cam.rotation_euler=(Vector(aim)-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.ortho_scale=ortho
camera((2.65,-5.2,2.75),(0,0,1.0),2.25)
scene.render.engine='CYCLES';scene.cycles.samples=10;scene.cycles.use_denoising=False;scene.render.resolution_x=520;scene.render.resolution_y=690;scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX';scene.render.image_settings.file_format='PNG'
# Preserve editable source body original weights and UV; .blend includes inspection material assignment.
bpy.ops.object.select_all(action='DESELECT');rig.select_set(True);body.select_set(True);ey.select_set(True);bpy.context.view_layer.objects.active=rig
bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(P/'marshal-body-v6.blend'))
bpy.ops.export_scene.gltf(filepath=str(P/'marshal-body-v6.glb'),export_format='GLB',use_selection=True,export_animations=False,export_yup=True)
(P/'diagnostics.json').write_text(json.dumps({'source_vertices':len(used),'source_faces':len(faces),'source_triangles':len(tris),'bones':len(rigdesc),'body_height_m':max(v.co.z for v in mesh.vertices),'weights':4,'morphs':morphs,'poses':reports,'note':'Single continuous body with opaque cloth UV-mask, not final garment geometry. Source eyes fitted and weighted to head. All poses synthetic, collision pairs are not clearance certification.'},indent=2))
# Render neutral bind and relaxed pose; hero and orthogonal view, then actual pose checks.
views=[('bind-front',clear,(0,-5,1.0),(0,0,.95),2.13),('relaxed-front',idle,(0,-5,1),(0,0,.95),2.13),('relaxed-side',idle,(5,0,1),(0,0,.95),2.13),('relaxed-back',idle,(0,5,1),(0,0,.95),2.13),('relaxed-hero',idle,(2.65,-5.2,2.2),(0,0,.95),2.13),('guard-hero',guard,(2.65,-5.2,2.2),(0,0,.95),2.13),('stride-hero',stride,(2.65,-5.2,2.2),(0,0,.95),2.13),('face',idle,(.72,-2,1.85),(0,-.02,1.77),.44)]
for name,func,pos,aim,ortho in views:
 if name not in ('relaxed-front','relaxed-hero'):continue
 func();camera(pos,aim,ortho)
 scene.render.filepath=str(P/(name+'.png'))
 bpy.ops.render.render(write_still=True)
 print('RENDERED',name,flush=True)
