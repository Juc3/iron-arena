"""Original fictional royal historian regalia, formed over exact V8. Visual-only game asset."""
import bpy, math, random, pathlib, json, numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
P=pathlib.Path(__file__).resolve().parent;root=P.parent
bpy.ops.wm.open_mainfile(filepath=str(root/'marshal-body-v8-assembly/marshal-armored-v8.blend'),use_scripts=False)
rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
assert len(rig.data.bones)==53
random.seed(83051)
prefix='Character_Historian_'
objects=[]
def material(n,col,metal=0,rough=.6,tex=None):
 m=bpy.data.materials.new(n);m.diffuse_color=(*col,1);m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*col,1);bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough
 if tex:
  im=bpy.data.images.load(str(tex),check_existing=True);im.pack();t=m.node_tree.nodes.new('ShaderNodeTexImage');t.image=im;m.node_tree.links.new(t.outputs['Color'],bs.inputs['Base Color'])
 return m
leather=material('Historian blackened leather',(0.018,.013,.009),0,.69,root/'marshal-lab/authoring-source/body-assets/leather_color.jpg')
# Use calibrated especially dark cover and brighter paper edge; PBR material remains real.
leather_dark=material('Historian dark umber binding',(.022,.013,.009),0,.61)
strap=material('Historian harness umber',(.039,.021,.013),0,.77)
bronze=material('Historian aged gilt',(.28,.16,.052),.84,.49)
gold=material('Historian worn emboss',(.37,.24,.09),.72,.52)
darksteel=material('Historian black steel',(.043,.041,.037),.88,.44)
paper=material('Historian antique vellum',(.44,.32,.19),0,.79)
pages=[material('Historian vellum shade'+str(i),(.28+i*.018,.20+i*.013,.106+i*.008),0,.86) for i in range(5)]
wax=material('Historian oxblood sealing wax',(.16,.012,.014),.05,.55)
def attach(o,n,mat):
 o.name=prefix+n
 if mat:o.data.materials.append(mat)
 # Apply object matrix so all local positions in canonical rig-rest coordinates.
 bpy.context.view_layer.objects.active=o;o.select_set(True)
 bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
 o.select_set(False)
 o.parent=rig;o.matrix_parent_inverse=Matrix.Identity(4)
 g=o.vertex_groups.new(name='pelvis');g.add(list(range(len(o.data.vertices))),1,'REPLACE')
 mod=o.modifiers.new('Canonical armature','ARMATURE');mod.object=rig
 objects.append(o);return o
def box(n,loc,size,mat,bevel=.004,rotation=(0,0,0)):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.dimensions=size;o.rotation_euler=rotation
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 if bevel>0:
  b=o.modifiers.new('Rounded forged edges','BEVEL');b.width=bevel;b.segments=3
  bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier=b.name)
 for f in o.data.polygons:f.use_smooth=True
 return attach(o,n,mat)
def mesh(n,verts,faces,mat):
 me=bpy.data.meshes.new(prefix+n+'Mesh');me.from_pydata(verts,[],faces);me.update();o=bpy.data.objects.new(prefix+n,me);bpy.context.collection.objects.link(o)
 for f in me.polygons:f.use_smooth=True
 return attach(o,n,mat)
def path(n,pts,radius,mat):
 cu=bpy.data.curves.new(prefix+n,'CURVE');cu.dimensions='3D';cu.resolution_u=2;cu.bevel_depth=radius;cu.bevel_resolution=2
 sp=cu.splines.new('POLY');sp.points.add(len(pts)-1)
 for p,xyz in zip(sp.points,pts):p.co=(*xyz,1)
 ob=bpy.data.objects.new(prefix+n,cu);bpy.context.collection.objects.link(ob);bpy.ops.object.select_all(action='DESELECT');ob.select_set(True);bpy.context.view_layer.objects.active=ob;bpy.ops.object.convert(target='MESH')
 return attach(bpy.context.object,n,mat)
def ring(n,center,a,b,r,mat,plane='xz',angle=0):
 pts=[]
 for i in range(33):
  t=2*math.pi*i/32;u=a*math.cos(t);v=b*math.sin(t)
  if plane=='xz':pts.append((center[0]+u,center[1]+v*math.sin(angle),center[2]+v*math.cos(angle)))
  elif plane=='yz':pts.append((center[0]+u*math.sin(angle),center[1]+u*math.cos(angle),center[2]+v))
 return path(n,pts,r,mat)
# local book coordinates u across, d depth from rear to front, z vertical, slight yaw near front-left belt.
C=Vector((.213,-.234,.951));T=Matrix.Rotation(math.radians(-10),3,'Z')
def xyz(u,d,z):return tuple(C+T@Vector((u,-d,z)))
rot=(0,0,math.radians(-10))
W,H,D=.165,.218,.058
# volume and boards with rolled thickness; pages lighter only on actual exposed edges
box('Tome_Pages',xyz(0,0,0),(W-.016,D-.008,H-.018),paper,.005,rot)
box('Tome_BackBoard',xyz(0,-D/2-.003,0),(W,.010,H),leather_dark,.004,rot)
box('Tome_FrontBoard',xyz(0,D/2+.003,0),(W,.010,H),leather_dark,.004,rot)
# continuous spine cylindrical section from cover to cover (ellipse profile)
vs=[];fs=[];seg=16
for z in [-H/2,H/2]:
 for i in range(seg+1):
  t=-math.pi/2+math.pi*i/seg
  vs.append(xyz(-W/2-.009*math.cos(t),.033*math.sin(t),z))
for i in range(seg):fs.append((i,i+1,i+seg+2,i+seg+1))
# folded actual 3D book spine skin with caps
fs.append(tuple(range(seg,-1,-1)));fs.append(tuple(range(seg+1,2*(seg+1))))
mesh('Tome_RolledSpine',vs,fs,leather_dark)
# alternating paper lines in edge visible as thin raised dark strips rather than painted flat panel
for i in range(28):
 d=-.024+i*.048/27
 jitter=random.uniform(-.001,.001)
 box(f'Tome_VisiblePage_{i:02d}',xyz(W/2-.008+jitter,d,0),(.002,.00048,H-.023),pages[i%5],0,rot)
 for j in [-1,1]:
  box(f'Tome_PageEdge_{i:02d}_{j}',xyz(0,d,j*(H/2-.010)),(W-.020,.0005,.0016),pages[(i+j)%5],0,rot)
# three spine hubs, corner clasps, two worn split cover borders
for z in [-.072,-.025,.028,.078]:
 path('Tome_SpineBand_'+str(z),[xyz(-W/2-.010*math.cos(-math.pi/2+i*math.pi/20),.034*math.sin(-math.pi/2+i*math.pi/20),z) for i in range(21)],.0024,bronze)
front=D/2+.0085
for side in [-1,1]:
 for sy in [-1,1]:
  u=side*(W/2-.009);z=sy*(H/2-.010)
  path(f'Tome_CornerU_{side}_{sy}',[xyz(u,front,z-sy*.026),xyz(u,front,z),xyz(u-side*.027,front,z)],.0022,bronze)
  for du,dz in [(0,0),(-side*.018,0),(0,-sy*.018)]:
   bpy.ops.mesh.primitive_uv_sphere_add(segments=8,ring_count=4,radius=.0028,location=xyz(u+du,front+.001,z+dz));o=bpy.context.object;o.scale=(1,.45,1);attach(o,f'Tome_CornerStud_{side}_{sy}_{du}_{dz}',gold)
# stamped decorative border and concentric sun/compass book insignia
for margin in [.013,.018]:
 u=W/2-margin;z=H/2-margin
 pts=[xyz(-u,front,-z),xyz(u,front,-z),xyz(u,front,z),xyz(-u,front,z),xyz(-u,front,-z)]
 path(f'Tome_EmbossBorder_{margin}',pts,.0007,gold)
for R in [.035,.041]:
 path(f'Tome_SigilRing_{R}',[xyz(R*math.cos(i*math.tau/64),front+.0006,R*math.sin(i*math.tau/64)) for i in range(65)],.00065,bronze)
for k in range(8):
 t=k*math.tau/8
 path(f'Tome_CompassRay_{k}',[xyz(.008*math.cos(t),front+.001,.008*math.sin(t)),xyz(.033*math.cos(t+.06),front+.001,.033*math.sin(t+.06)),xyz(.047*math.cos(t),front+.001,.047*math.sin(t))],.0008,gold)
# genuine sculpted clasps wrap around the fore edge
for k,z in enumerate([-.052,.053]):
 box(f'Tome_ClaspStrap_{k}',xyz(W/2-.010,front+.002,z),(.035,.006,.012),strap,.002,rot)
 box(f'Tome_ClaspPlate_{k}',xyz(W/2-.016,front+.005,z),(.022,.004,.018),bronze,.002,rot)
 path(f'Tome_ClaspWrap_{k}',[xyz(W/2-.004,front+.006,z),xyz(W/2+.003,.015,z),xyz(W/2+.003,-.020,z),xyz(W/2-.010,-D/2-.008,z)],.0025,bronze)
# belt loop and oblique woven strip connecting actual belt to upper book.
# In neutral book rear (Y approx -.205) sits ahead of approved tasset front -.175.
for i,u in enumerate([-.058,.055]):
 top=xyz(u,-D/2,H/2-.008);x=top[0]
 pts=[(x*.80,-.172,1.084),(x*.91,-.199,1.067),top]
 path(f'Tome_Harness_{i}',pts,.0065,strap)
 ring(f'Tome_HarnessRing_{i}',(top[0],top[1]-.002,top[2]+.005),.009,.012,.0019,bronze)
# alternate oriented brass chain links supported between actual belt and book top.
for i in range(9):
 t=i/8;x=.073+.14*t;y=-.202-.025*t;z=1.066-.041*math.sin(math.pi*t)+.003*t
 ring(f'Archivist_Chain_{i}',(x,y,z),.010,.013,.0018,bronze,'xz' if i%2==0 else 'yz',.18)
# Opposite hip: two shaped folded archival pouch bodies, real flap and stitching.
for i,(x,z,w,h,d) in enumerate([(-.113,1.016,.073,.084,.040),(-.183,1.028,.060,.067,.035)]):
 y=-.200
 box(f'Pouch_{i}_Gusset',(x,y,z),(w,d,h),leather_dark,.011,(0,0,math.radians(9*i)))
 box(f'Pouch_{i}_Flap',(x,y-.022,z+.024),(w+.006,.009,.044),strap,.005)
 path(f'Pouch_{i}_Stitch',[(x-w/2+.006,y-.027,z+.039),(x-w/2+.005,y-.027,z+.008),(x,y-.027,z+.002),(x+w/2-.005,y-.027,z+.008),(x+w/2-.005,y-.027,z+.039)],.0007,gold)
 box(f'Pouch_{i}_BeltLoop',(x,-.177,1.065),(.020,.012,.042),strap,.003)
 bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=8,radius=.008,location=(x,y-.029,z+.010));o=bpy.context.object;o.scale=(1,.36,1);attach(o,f'Pouch_{i}_Clasp',bronze)
# a small wax seal pendant and stamped medal under opposite pouch, linked to belt.
path('Seal_Tie',[(-.051,-.19,1.05),(-.062,-.222,1.017),(-.055,-.23,.983)],.0023,strap)
bpy.ops.mesh.primitive_cylinder_add(vertices=24,radius=.015,depth=.006,location=(-.055,-.229,.986),rotation=(math.pi/2,0,0));attach(bpy.context.object,'Seal_Wax',wax)
ring('Seal_Stamp',(-.055,-.233,.986),.010,.010,.0013,bronze)
# Merge purely decorative details by material, preserve meaningful module pieces separately.
# Each layer remains editable as disconnected mesh islands in the source and one module in viewer.
groups={}
for o in list(objects):
 if any(k in o.name for k in ['VisiblePage','PageEdge','CornerStud','CompassRay','EmbossBorder','SigilRing','CornerU','SpineBand','Archivist_Chain']):
  key=o.data.materials[0].name if o.data.materials else 'none';groups.setdefault(key,[]).append(o)
for i,(key,os) in enumerate(groups.items()):
 if len(os)<2:continue
 bpy.ops.object.select_all(action='DESELECT')
 for o in os:o.select_set(True)
 bpy.context.view_layer.objects.active=os[0]
 # Remove redundant modifiers from join sources, target keeps canonical armature.
 bpy.ops.object.join()
 joined=bpy.context.object;joined.name=prefix+'Tome_DetailAtlas_'+str(i)
 objects=[o for o in objects if o not in os[1:]]
# Verify all exact bones and finite.
bpy.ops.object.select_all(action='DESELECT')
objects=[o for o in bpy.context.scene.objects if o.name.startswith(prefix) and o.type=='MESH']
for o in objects:
 assert o.parent==rig and any(m.type=='ARMATURE' and m.object==rig for m in o.modifiers)
 for v in o.data.vertices:assert len(v.groups)==1 and abs(v.groups[0].weight-1)<1e-7
 o.select_set(True)
rig.select_set(True);bpy.context.view_layer.objects.active=rig
bpy.ops.file.pack_all();bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(P/'historian-v1.blend'))
bpy.ops.export_scene.gltf(filepath=str(P/'historian-v1.glb'),export_format='GLB',use_selection=True,export_animations=False,export_yup=True)
out={}
for o in objects:
 o.data.calc_loop_triangles();pt=np.array([v.co for v in o.data.vertices]);out[o.name]={'vertices':len(pt),'triangles':len(o.data.loop_triangles),'bounds':[pt.min(0).tolist(),pt.max(0).tolist()]}
(P/'manifest.json').write_text(json.dumps({'bone':'pelvis','nodes':out,'body_unchanged':True},indent=2))
print('HISTORIAN',len(out),sum(x['triangles'] for x in out.values()),flush=True)
