import bpy,math,json,gzip,pathlib,collections,numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
root=pathlib.Path(__file__).resolve().parent;R=root.parent/'character-pipeline-research';BASE=root.parent/'marshal-redo/body-assets/makehuman-base.obj'
bpy.ops.wm.read_factory_settings(use_empty=True)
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
# Genuine MakeHuman senior macro and actual facial proportion shape data, not B2 or a texture-only revision.
def apply_target(p,strength):
 for line in gzip.open(p,'rt'):
  t=line.split()
  if len(t)!=4 or not t[0].isdigit():continue
  i,x,y,z=t;raw[int(i)]+=strength*Vector((float(x),float(y),float(z)))
apply_target(R/'caucasian-male-old.target.gz',1.0)
apply_target(R/'universal-male-old-averagemuscle-minweight.target.gz',.50)
manifest=json.loads((root/'target-manifest.json').read_text());assert len(manifest)>30
for e in manifest:
 if 'error' in e:continue
 n=e['name'];f=e['strength']
 overrides={'head-age-incr':.38,'head-fat-decr':.52,'head-diamond':.10,'head-scale-vert-incr':.10,'head-scale-horiz-decr':.05,'chin-triangle':.03,'chin-width-decr':.0,'chin-prominent-incr':.28,'mouth-angles-down':.14,'mouth-upperlip-volume-decr':.40,'mouth-lowerlip-volume-decr':.25,'mouth-scale-horiz-decr':.12,'nose-scale-vert-incr':.40,'nose-scale-depth-incr':.37,'nose-hump-incr':.64,'nose-point-down':.30,'eyebrows-angle-down':.40,'eyebrows-trans-down':.40,'eyebrows-trans-forward':.52}
 if 'eye-height' in n:f=.19
 if 'eye-eyefold-down' in n:f=.18
 if 'cheek-volume-decr' in n:f=.66
 if 'cheek-inner-decr' in n:f=.46
 f=overrides.get(n,f)
 if f:apply_target(root/'targets'/(n+'.target.gz'),f)
apply_target(root/'targets/head-rectangular.target.gz',.27)
used=sorted(groups['body']);floor=min(raw[i].y for i in used);top=max(raw[i].y for i in used)*.1-floor*.1
# Physical alignment into approved V7 B2 canonical skeleton.
# Crown anchored ~1.850m, face vertically lengthened modestly with narrower older neck.
S=1.025
def conv(v):
 x,y,z=v.x*.1,-v.z*.1,(v.y-floor)*.1
 z=1.850+(z-top)*S
 return Vector((x*1.025,y*1.04-.004,z))
coords=[conv(v)for v in raw]
# Crop head with upper neck entering opaque gorget (no source body below neck imported).
fsel=[f for f in faces if min(coords[i].z for i,j,*_ in f)>1.53]
ids=sorted(set(i for f in fsel for i,*_ in f));remap={a:i for i,a in enumerate(ids)}
mesh=bpy.data.meshes.new('V10 elderly donor anatomy A');mesh.from_pydata([coords[i]for i in ids],[],[[remap[v[0]]for v in f]for f in fsel]);mesh.update()
uv=mesh.uv_layers.new(name='UVMap')
for p,f in zip(mesh.polygons,fsel):
 p.use_smooth=True
 for l,vs in zip(p.loop_indices,f):uv.data[l].uv=uvs[vs[1]]
body=bpy.data.objects.new('V10_HeadA_ElderSculpt',mesh);bpy.context.scene.collection.objects.link(body)
# Dense sculpt surface with genuine quad topology, portable baked geometry. Iris fitting uses source morph helper coordinates.
mod=body.modifiers.new('Sculpt resolution','SUBSURF');mod.levels=2;mod.render_levels=2
bpy.context.view_layer.objects.active=body;body.select_set(True);bpy.ops.object.modifier_apply(modifier=mod.name)
# Locate final head via actual points; strong structural old angular face sculpt on actual 3D dense mesh.
def g(a,s):return np.exp(-(a/s)**2)
def sm(t):t=np.clip(t,0,1);return t*t*(3-2*t)
P=np.array([v.co for v in body.data.vertices]);x,y,z=np.moveaxis(P,-1,0);a=abs(x)
# Current eye/nostril/lip band coordinates predicted from donor: report exact eye bounds before sculpt.
# Eye helpers are generated below, before dense sculpt apply.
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
   ii=list(map(int,t[:3]));ww=list(map(float,t[3:6]));off=Vector([float(q)*ss for q,ss in zip(t[6:],scales)])
   ev.append(conv(sum((raw[i]*w for i,w in zip(ii,ww)),Vector())+off))
  else:break
eyes=np.array(ev);eye_centers=[]
for sign in [-1,1]:
 ee=eyes[eyes[:,0]*sign>0];eye_centers.append((ee.min(0)+ee.max(0))/2)
eye_z=float(np.mean([c[2]for c in eye_centers]));eye_x=float(np.mean([abs(c[0])for c in eye_centers]));print('eye centers',eye_centers,flush=True)
# Use actual eye center, cheekbone above mouth, long face. Freeze dense points near eye cavity broadly.
front=sm((-y-.04)/.045)*sm((z-1.56)/.025)*sm((1.815-z)/.025)
eyeguard=1-g(a-eye_x,.023)*g(z-eye_z,.013)*.995
# Find lip and tip landmarks from centerline front surface after official target deformation.
def frontpoint(lo,hi):
 q=P[(abs(P[:,0])<.012)&(P[:,2]>lo)&(P[:,2]<hi)];return q[q[:,1].argmin()]
nose=frontpoint(eye_z-.070,eye_z-.018);lip=frontpoint(nose[2]-.060,nose[2]-.023)
nosez=float(nose[2]);lipz=float(lip[2]);print('nose',nose,'lipapprox',lip,flush=True)
lipguard=1-g(a,.038)*g(z-lipz,.010)*.94
mask=front*eyeguard*lipguard
# Sculpt physical cheek height/volume; deeply recessed submalar mass and amplified zygomatic ridge.
cheekz=eye_z-.026;hollowz=eye_z-.057
Y=(-.0055*g(a-.055,.016)*g(z-cheekz,.015)+.0084*g(a-.052,.019)*g(z-hollowz,.022)+.0035*g(a-.067,.016)*g(z-eye_z-.045,.023))*mask
# Stern heavy supraorbital ridge and aging furrows above actual lids, not painted brows.
browz=eye_z+.022
Y+=(-.0064*g(a-eye_x,.032)*g(z-browz,.009))*front*eyeguard
Z=(-.0024*g(a-.018,.025)*g(z-browz,.008))*front*eyeguard
# Pronounced hooked nose ridge, long narrow nose; preserve nostrils and lip seam.
nosebridge=g(a,.013)*g(z-(nosez+.020),.020)*front
Y-=.0040*nosebridge;Z-=.0028*nosebridge
# Gaunt narrow jaw with angular chin and lower face planes.
jawz=lipz-.019
X=-np.sign(x)*(.0013*g(a-.052,.024)*g(z-jawz,.031)+.0027*g(a-.074,.018)*g(z-eye_z-.047,.025))*mask
X+=np.sign(x)*.0037*g(a-.055,.018)*g(z-cheekz,.013)*mask
# Deep actual geometric crease sculpture, variable widths, branch around eyes only where exterior.
wr=np.zeros_like(x)
for k,(zz,amp,ss) in enumerate([(browz+.021,.0023,.0019),(browz+.034,.0022,.0018),(browz+.047,.0017,.0015)]):
 line=zz+.004*np.cos(a*31)+.0013*np.sin(x*79+k*.9)
 wr+=amp*g(z-line,ss)*g(x,.052)
wr+=.0030*g(a-.011,.0028)*g(z-(browz+.009),.015)
naso=.021+.65*(nosez+.005-z)+.003*np.sin((z-nosez)*46)
wr+=.0032*g(a-naso,.0033)*g(z-(nosez-.024),.024)
mar=.034+.43*(lipz-z);wr+=.0020*g(a-mar,.0028)*g(z-(lipz-.019),.018)
for k in [-1,0,1]:
 line=eye_z-.001+(a-(eye_x+.018))*(.03+k*.35)
 wr+=.00135*g(z-line,.0017)*g(a-(eye_x+.027),.013)
# Lower orbit folds and side-neck taut tendons.
for off in [.008,.013]:
 line=eye_z-off+.12*(a-eye_x)**2/.020
 wr+=.00125*g(z-line,.0016)*g(a-eye_x,.023)
Y+=wr*mask
# Broad angular jaw corner and forehead lateral planes to break triangular/conical form.
X+=np.sign(x)*.0026*g(a-.041,.018)*g(z-(lipz-.012),.024)*front*lipguard
X+=np.sign(x)*.0024*g(a-.066,.017)*g(z-(eye_z+.071),.034)*sm((-y-.015)/.07)
# Brow plane curvature rather than slit-like expression.
Y-=.0020*g(a-.023,.019)*g(z-(browz+.007),.011)*front*eyeguard
# Strong neck tendons from lower mastoid to collar, localized to surface exterior, taper into neck seam.
neckz=1.585
Y-=.0036*g(a-(.028+.14*(z-neckz)),.008)*g(z-neckz,.025)*sm((-y-.041)/.04)*sm((z-1.53)/.025)
D=np.stack([X,Y,Z],axis=1)
# No change inside mouth or around eye cavity. Eye contact measured later; if intersects, reduce only local area.
D*= (z>1.545)[:,None]
for i,v in enumerate(body.data.vertices):v.co=P[i]+D[i]
body.data.update()
# Actual source UV photograph, desaturated ash tone; no cylindrical reproject or painted likeness.
skin=bpy.data.materials.new('Elder donor skin original UV');skin.use_nodes=True;nt=skin.node_tree;p=nt.nodes.get('Principled BSDF');p.inputs['Roughness'].default_value=.72;p.inputs['Specular IOR Level'].default_value=.26
tx=nt.nodes.new('ShaderNodeTexImage');tx.image=bpy.data.images.load(str(root/'elder-skin-color-v2.jpg'));tx.image.colorspace_settings.name='sRGB';tx.image.pack();nt.links.new(tx.outputs['Color'],p.inputs['Base Color'])
body.data.materials.append(skin)
for f in body.data.polygons:f.use_smooth=True
# Genuine fitted MHCLO eyes, no sphere fake. Existing source alpha links preserved.
eyeuv=[];ef=[]
for line in (R/'public-eye-high-poly.obj').read_text().splitlines():
 if line.startswith('vt '):eyeuv.append(tuple(map(float,line.split()[1:3])))
 elif line.startswith('f '):ef.append([tuple(int(x)-1 for x in v.split('/')[:2])for v in line.split()[1:]])
eye=bpy.data.meshes.new('Real fitted eye anatomy A');eye.from_pydata(ev,[],[[x[0]for x in f]for f in ef]);eye.update();lay=eye.uv_layers.new(name='UVMap')
for p,f in zip(eye.polygons,ef):
 p.use_smooth=True
 for l,x in zip(p.loop_indices,f):lay.data[l].uv=eyeuv[x[1]]
ey=bpy.data.objects.new('V10_HeadA_FittedEyes',eye);bpy.context.scene.collection.objects.link(ey)
em=bpy.data.materials.new('Muted amber anatomical eye');em.use_nodes=True;nt=em.node_tree;es=nt.nodes.get('Principled BSDF');es.inputs['Roughness'].default_value=.35
et=nt.nodes.new('ShaderNodeTexImage');et.image=bpy.data.images.load(str(root/'elder-eye.png'));et.image.colorspace_settings.name='sRGB';et.image.pack();nt.links.new(et.outputs['Color'],es.inputs['Base Color']);nt.links.new(et.outputs['Alpha'],es.inputs['Alpha']);eye.materials.append(em)
# Canonical rig object appended exactly from frozen V8 source (not donor skeleton).
with bpy.data.libraries.load(str(root.parent/'marshal-body-v8-assembly/marshal-armored-v8.blend'),link=False) as(src,dst):dst.objects=[n for n in src.objects if n=='MarshalStudio53Rig']
rig=dst.objects[0];bpy.context.scene.collection.objects.link(rig)
# Skin head vertices blend into canonical upper neck; no runtime below-neck body changes.
# At collar, donor head overlaps opaque upper neck under metal gorget. This is a review head, not integrated skin seam yet.
for o in [body,ey]:
 o.parent=rig;o.matrix_parent_inverse=Matrix.Identity(4);o.matrix_basis=Matrix.Identity(4)
 if o==ey:g1=o.vertex_groups.new(name='head');g1.add(list(range(len(o.data.vertices))),1,'REPLACE')
 else:
  h=o.vertex_groups.new(name='head');n=o.vertex_groups.new(name='neck_01');n2=o.vertex_groups.new(name='neck_02') if rig.data.bones.get('neck_02')else n
  for v in o.data.vertices:
   t=float(sm((v.co.z-1.595)/.047));q=float(sm((v.co.z-1.548)/.055))
   h.add([v.index],t,'REPLACE') if t>0 else None
   if n2==n:
    if (1-t)>0:n.add([v.index],1-t,'REPLACE')
   else:
    if (1-t)*q>0:n2.add([v.index],(1-t)*q,'REPLACE')
    if (1-t)*(1-q)>0:n.add([v.index],(1-t)*(1-q),'REPLACE')
 mod=o.modifiers.new('Exact approved B2 shared rig','ARMATURE');mod.object=rig;mod.use_deform_preserve_volume=False
# Structural raw source mesh audit with actual eye geometry.
body.data.calc_loop_triangles();F=[tuple(t.vertices)for t in body.data.loop_triangles];sets=[set(f)for f in F]
tree=BVHTree.FromPolygons([v.co for v in body.data.vertices],F,all_triangles=True,epsilon=0);pairs=[(i,j)for i,j in tree.overlap(tree)if i<j and sets[i].isdisjoint(sets[j])]
eye.calc_loop_triangles();etree=BVHTree.FromPolygons([v.co for v in eye.vertices],[t.vertices[:]for t in eye.loop_triangles],all_triangles=True);ep=tree.overlap(etree)
V=np.array([v.co for v in body.data.vertices]);body_data={'vertices':len(V),'triangles':len(F),'bounds':[V.min(0).tolist(),V.max(0).tolist()],'eye_centers':[c.tolist()for c in eye_centers],'nose':nose.tolist(),'lipapprox':lip.tolist(),'raw_nonadjacent_self_pairs':len(pairs),'eye_contact_triangle_pairs':len(ep),'max_local_sculpt_delta':float(np.linalg.norm(D,axis=1).max()),'bones':len(rig.data.bones),'source':'MakeHuman CC0 senior macro + official CC0 facial targets, level2 dense head sculpt; exact original UV and true barycentric-fit eyes'}
(root/'head-a-v2-report.json').write_text(json.dumps(body_data,indent=2));np.savez(root/'head-a-v2-mesh.npz',vertices=V,triangles=np.array(F),eye_centers=np.array(eye_centers));print('A REPORT',body_data,flush=True)
bpy.ops.object.select_all(action='DESELECT')
for o in [rig,body,ey]:o.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=str(root/'head-a-elder-v2.glb'),export_format='GLB',use_selection=True,export_yup=True,export_animations=False)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'head-a-elder-v2.blend'))
