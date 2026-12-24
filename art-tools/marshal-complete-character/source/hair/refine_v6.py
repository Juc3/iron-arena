import bpy,math,pathlib,random,json
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
from math import sin,cos,pi
root=pathlib.Path(__file__).resolve().parent
rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE');body=bpy.data.objects['Body_Inspection'];sc=Vector((0,-.045,1.745))
vs=[v.co.copy()for v in body.data.vertices];fs=[tuple(f.vertices)for f in body.data.polygons if f.center.z>1.595];bv=BVHTree.FromPolygons(vs,fs)
rng=random.Random(86541)
def norm(v):return v.normalized() if v.length>1e-9 else Vector((0,0,1))
def sphere(theta,phi):return Vector((sin(theta)*sin(phi),-cos(theta)*sin(phi),cos(phi)))
def scalp(theta,phi):
 d=sphere(theta,phi);p,n,i,dist=bv.ray_cast(sc+d*.40,-d,.45)
 return (p,norm(n)) if p is not None else(sc+d*.10,d)
def sm(t):t=max(0,min(1,t));return t*t*(3-2*t)
pos=[];uv=[];faces=[];mi=[];cards=0
# Cover the actual central rear scalp with individually curved overlapping strands,
# using three staggered depth rows and no opaque cap. Center back only.
for layer in range(3):
 for row in range(6):
  for col in range(9):
   startTheta=pi+(col-4)*.12 + rng.uniform(-.039,.039)
   startPhi=.38+row*.243+rng.uniform(-.07,.07)
   endPhi=1.85+rng.uniform(.10,.34)+.05*layer
   if endPhi<startPhi+.25:endPhi=startPhi+.25
   targetTheta=pi+(startTheta-pi)*.77+rng.uniform(-.09,.09)
   width=rng.uniform(.010,.019)*(1 if layer<2 else .85)
   phase=rng.uniform(0,2*pi);path=[];norms=[]
   for j in range(14):
    t=j/13;theta=startTheta+(targetTheta-startTheta)*t+.035*sin(pi*t+phase)*sin(pi*t)
    phi=startPhi+(endPhi-startPhi)*t
    p,n=scalp(theta,phi)
    lift=.0025+.003*layer+(.006+.004*layer)*sin(pi*t)
    p=p+n*lift
    p.y+=.008*sm((t-.68)/.32)
    p.z-=.010*sm((t-.68)/.32)
    p.z=max(p.z,1.646)
    path.append(p);norms.append(n)
   off=len(pos)
   for j,p in enumerate(path):
    t=j/13;d=norm(path[min(13,j+1)]-path[max(0,j-1)]);n=norms[j];s=norm(n.cross(d));w=width*(.63+.37*sin(pi*t))*(1-.78*t*t)
    pos.extend([p-s*w*.5,p+n*w*.055,p+s*w*.5]);uv.extend([(0,t),(.5,t),(1,t)])
   m=rng.choices([0,1,2],[.38,.48,.14] if layer==0 else [.13,.58,.29])[0]
   for j in range(13):
    a=off+3*j;faces.extend([(a,a+1,a+4,a+3),(a+1,a+2,a+5,a+4)]);mi.extend([m,m])
   cards+=1
me=bpy.data.meshes.new('Character_Hair_Backfill_StrandMesh');me.from_pydata(pos,[],faces);me.update()
o=bpy.data.objects.new('Character_Hair_Backfill',me);bpy.context.scene.collection.objects.link(o);o.parent=rig;o.matrix_parent_inverse=Matrix.Identity(4);o.matrix_basis=Matrix.Identity(4)
for name in ['V9 Silver root charcoal','V9 Ash silver layered strands','V9 Ivory silver highlights']:me.materials.append(bpy.data.materials[name])
for p,m in zip(me.polygons,mi):p.material_index=m;p.use_smooth=True
l=me.uv_layers.new(name='StrandUV')
for lp in me.loops:l.data[lp.index].uv=uv[lp.vertex_index]
g=o.vertex_groups.new(name='head');g.add(list(range(len(me.vertices))),1,'REPLACE');mod=o.modifiers.new('Canonical head skin','ARMATURE');mod.object=rig;o['card_count']=cards;o['assembly_module']='hair';o['attachment_bone']='head'
(root/'hair-v6-backfill.json').write_text(json.dumps({'cards':cards,'verts':len(me.vertices),'tris':len(me.polygons)*2,'motion':'head rigid; short rear layer tips stop above neckline'},indent=2))
bpy.ops.wm.save_as_mainfile(filepath=str(root/'hair-v6.blend'))
bpy.ops.object.select_all(action='DESELECT');rig.select_set(True)
for o in bpy.context.scene.objects:
 if o.name.startswith(('Character_Hair_','Character_Beard_')):o.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=str(root/'hair-v6.glb'),use_selection=True,export_format='GLB',export_animations=False,export_yup=True)
