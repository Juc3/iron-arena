import bpy,bmesh,numpy as np,pathlib,math,json
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
root=pathlib.Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(root/'mint-old-man-original.glb'))
o=next(o for o in bpy.context.scene.objects if o.type=='MESH');o.name='V10_HeadB_ElderDonor'
p=np.load(root/'mint-normalized.npz')['V']
for v,co in zip(o.data.vertices,p):v.co=co
o.matrix_world=Matrix.Identity(4)
# Canonical scalp contour: compress raised flat hair cap; preserve forehead, ears and face.
for v in o.data.vertices:
 x,y,z=v.co
 if z>1.815:
  t=min(1,max(0,(z-1.815)/.035));t=t*t*(3-2*t)
  v.co.z-=.010*t
# Weld source glTF duplicate seam positions; UV loops stay intact.
bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=.000015);bm.to_mesh(o.data);bm.free()
bpy.context.view_layer.objects.active=o;o.select_set(True)
mod=o.modifiers.new('Dense eyelid sculpt support','SUBSURF');mod.subdivision_type='SIMPLE';mod.levels=1;mod.render_levels=1;bpy.ops.object.modifier_apply(modifier=mod.name)
# Exact almond-shaped holes in actual face (negative Y), with retained outside lid tissue.
# Iris center at visible pupil, surface behind existing brow. Circumference fits against separate eyeball.
xc=.034;zc=1.7215;radx=.0148;rady=.0037;cy=-.113;rx=.017;ry=.0172;rz=.0145
def aperture(co):
 x,y,z=co;u=(abs(x)-xc)/radx;v=(z-zc-.055*(abs(x)-xc))/rady
 return u*u+v*v
bm=bmesh.new();bm.from_mesh(o.data)
cut=[f for f in bm.faces if f.calc_center_median().y<-.10 and aperture(f.calc_center_median())<1]
cset=set(cut);border={v for f in cut for e in f.edges if any(g not in cset for g in e.link_faces) for v in e.verts}
rim=[]
for v in border:
 x,y,z=v.co; s=1 if x>0 else -1
 u=(abs(x)-xc)/radx;w=(z-zc-.055*(abs(x)-xc))/rady
 theta=math.atan2(w,u)
 a=radx*math.cos(theta); b=rady*math.sin(theta)
 # Smooth lid contour, retained original y shape but measured against exact ellipsoid to occlude white outside.
 xx=s*(xc+a);zz=zc+.055*a+b
 eyefront=cy-ry*math.sqrt(max(.007,1-(a/rx)**2-((zz-zc)/rz)**2))
 yy=min(y,eyefront-.0011)
 v.co=Vector((xx,yy,zz));rim.append((xx,yy,zz))
bmesh.ops.delete(bm,geom=cut,context='FACES_ONLY')
for v in list(bm.verts):
 if not v.link_faces:bm.verts.remove(v)
bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);bm.to_mesh(o.data);bm.free();o.data.update()
for f in o.data.polygons:f.use_smooth=True
# Skin from original UVs. Stand-in source texture toned through image until specialist's atlas is available.
skin=o.data.materials[0];skin.name='Mint CC0 weathered skin';nt=skin.node_tree;bs=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED')
skin_dir=root.parent/'marshal-body-v10-skin';imgs={n.image.name:n for n in nt.nodes if n.type=='TEX_IMAGE'}
for name,asset,space in [('diffuse','ash-color.png','sRGB'),('normal','ash-normal.png','Non-Color'),('orm','ash-orm.png','Non-Color')]:
 f=skin_dir/asset
 if f.exists():
  n=next(n for k,n in imgs.items() if name in k.lower());n.image=bpy.data.images.load(str(f));n.image.colorspace_settings.name=space;n.image.pack()
if not (skin_dir/'ash-color.png').exists():
 # Use baked image-adjust rather than nonportable shader math.
 from array import array
 n=next(n for k,n in imgs.items() if 'diffuse' in k.lower());im=n.image;buf=np.empty(len(im.pixels),dtype=np.float32);im.pixels.foreach_get(buf);a=buf.reshape((-1,4));grey=a[:,:3]@np.array([.24,.65,.11]);a[:,:3]=a[:,:3]*.34+grey[:,None]*np.array([.49,.48,.43]);a[:,:3]*=.69;im.pixels.foreach_set(buf);im.filepath_raw=str(root/'head-b-base-temp.png');im.file_format='PNG';im.save();im.pack()
bs.inputs['Roughness'].default_value=.77
# Eye surfaces: analytic full ellipsoid with small darkened iris/pupil concentric caps, front-facing on -Y, proper catchlight roughness. 
# Parameterization axis -Y; material bands assigned based on angle. Narrow eyelid obscures the back sphere.
def mat(n,c,rough):
 m=bpy.data.materials.new(n);m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*c,1);bs.inputs['Roughness'].default_value=rough;return m
sclera=mat('Bone muted sclera',(.075,.063,.047),.29);rimM=mat('Limbal ring',(.025,.019,.012),.31);iris=mat('Olive amber iris',(.105,.058,.021),.25);pupil=mat('Dark pupil',(.006,.007,.006),.22)
eyes=[]
for sign in [-1,1]:
 # high-detail rings with radial iris topology; radius ~3.8mm pupil 1.9mm.
 # Camera centerline optical axes neutral and symmetric. 
 theta=[0,.045,.085,.115,.14,.175,.215,.25,.285,.32,.37,.45,.53,.65,.8,1.0,1.25,1.5,1.75,2.,2.25,2.5,2.75,3.0,math.pi]
 N=72;vs=[];faces=[];bands=[]
 for t in theta:
  for j in range(N):
   phi=2*math.pi*j/N
   vs.append((sign*xc+rx*math.sin(t)*math.cos(phi),cy-ry*math.cos(t),zc+rz*math.sin(t)*math.sin(phi)))
 for i in range(len(theta)-1):
  for j in range(N):
   faces.append((i*N+j,i*N+(j+1)%N,(i+1)*N+(j+1)%N,(i+1)*N+j));bands.append(i)
 m=bpy.data.meshes.new('Independent anatomical eyeball');m.from_pydata(vs,[],faces);m.update()
 eye=bpy.data.objects.new('V10_HeadB_Eye_'+('L'if sign<0 else 'R'),m);bpy.context.scene.collection.objects.link(eye)
 for ma in (sclera,rimM,iris,pupil):m.materials.append(ma)
 for f,i in zip(m.polygons,bands):f.use_smooth=True;f.material_index=3 if i<4 else 2 if i<8 else 1 if i<9 else 0
 # clean coincident pole rings
 b=bmesh.new();b.from_mesh(m);bmesh.ops.remove_doubles(b,verts=b.verts[:],dist=.000001);bmesh.ops.recalc_face_normals(b,faces=b.faces[:]);b.to_mesh(m);b.free()
 eyes.append(eye)
# Exact canonical B2 rig unchanged from V8; no body or armor edited.
with bpy.data.libraries.load(str(root.parent/'marshal-body-v8-assembly/marshal-armored-v8.blend'),link=False)as(src,dst):dst.objects=[n for n in src.objects if n=='MarshalStudio53Rig']
rig=dst.objects[0];bpy.context.scene.collection.objects.link(rig)
def sm(t):t=max(0,min(1,t));return t*t*(3-2*t)
for ob in [o,*eyes]:
 ob.parent=rig;ob.matrix_parent_inverse=Matrix.Identity(4);ob.matrix_basis=Matrix.Identity(4)
 h=ob.vertex_groups.new(name='head')
 if ob!=o:h.add(list(range(len(ob.data.vertices))),1,'REPLACE')
 else:
  neck=ob.vertex_groups.new(name='neck_01');neck2=ob.vertex_groups.new(name='neck_02') if rig.data.bones.get('neck_02') else neck
  for v in ob.data.vertices:
   t=sm((v.co.z-1.595)/.047);q=sm((v.co.z-1.548)/.055)
   for gg,w in ([(h,t),(neck,1-t)] if neck2==neck else [(h,t),(neck2,(1-t)*q),(neck,(1-t)*(1-q))]):
    if w>0:gg.add([v.index],w,'REPLACE')
 mod=ob.modifiers.new('Canonical shared 53 rig','ARMATURE');mod.object=rig
o.data.calc_loop_triangles();V=np.array([v.co for v in o.data.vertices]);F=np.array([t.vertices[:]for t in o.data.loop_triangles])
np.savez(root/'head-b-mesh.npz',V=V,F=F)
report={'donor':'Mint old man CC0, original glTF/UV maps','vertices':len(V),'triangles':len(F),'bounds':[V.min(0).tolist(),V.max(0).tolist()],'cut_faces':len(cut),'lid_boundary_samples':len(rim),'eye_centers':[[-xc,cy,zc],[xc,cy,zc]],'canonical_bones':len(rig.data.bones),'texture_specialist':(skin_dir/'ash-color.png').exists(),'scope':'standalone head candidate; not body/armor integration'}
(root/'head-b-report.json').write_text(json.dumps(report,indent=2));print(report,flush=True)
bpy.ops.object.select_all(action='DESELECT')
for ob in [rig,o,*eyes]:ob.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.ops.wm.save_as_mainfile(filepath=str(root/'head-b-elder.blend'))
bpy.ops.export_scene.gltf(filepath=str(root/'head-b-elder.glb'),export_format='GLB',use_selection=True,export_yup=True,export_animations=False)
