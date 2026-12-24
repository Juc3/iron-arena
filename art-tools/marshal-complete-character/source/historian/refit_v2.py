"""Conservative zero-pair diagnostic candidate, preserving original book geometry."""
import bpy,pathlib,math,numpy as np,json
from mathutils import Vector,Matrix
P=pathlib.Path(__file__).resolve().parent
bpy.ops.wm.open_mainfile(filepath=str(P/'historian-v1.blend'),use_scripts=False)
rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
# Translate actual original geometry by chosen conservative pelvis-fit offset.
# Harness loops at the body attachment remain rooted and extend to new book mount.
for o in list(bpy.context.scene.objects):
 if not o.name.startswith('Character_Historian_') or o.type!='MESH':continue
 if '_Tome_' in o.name:
  if '_Harness_' in o.name and 'Ring' not in o.name:
   yy=[v.co.y for v in o.data.vertices];y0,y1=min(yy),max(yy)
   for v in o.data.vertices:
    k=max(0,min(1,(y1-v.co.y)/(y1-y0+1e-8)))
    v.co+=Vector((0,-.075*k,.090*k))
  else:
   for v in o.data.vertices:v.co+=Vector((0,-.075,.09))
 elif '_Pouch_' in o.name:
  if 'BeltLoop' in o.name:
   for v in o.data.vertices:
    k=max(0,min(1,(1.085-v.co.z)/.05));v.co+=Vector((0,-.045*k,.045*k))
  else:
   for v in o.data.vertices:v.co+=Vector((0,-.045,.045))
# A broad leather connecting tab between original belt and book, held under upper rear book corners.
mat=bpy.data.materials['Historian harness umber'];objects=[]
def band(name,p0,p1,width=.018,th=.004):
 a,b=Vector(p0),Vector(p1);d=b-a;side=Vector((1,0,0));side=(side-d.normalized()*side.dot(d.normalized())).normalized()*width/2;n=d.normalized().cross(side.normalized())*th/2
 verts=[a-side-n,a+side-n,b+side-n,b-side-n,a-side+n,a+side+n,b+side+n,b-side+n]
 faces=[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)]
 me=bpy.data.meshes.new(name+'Mesh');me.from_pydata(verts,[],faces);me.update();o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o);o.parent=rig;o.data.materials.append(mat);g=o.vertex_groups.new(name='pelvis');g.add(list(range(8)),1.,'REPLACE');m=o.modifiers.new('Canonical armature','ARMATURE');m.object=rig
 return o
# Each p0 aligns with front side of V8 belt; no decorative floating connectors.
band('Character_Historian_Tome_HarnessAnchor_L',(.145,-.179,1.082),(.166,-.218,1.113))
band('Character_Historian_Tome_HarnessAnchor_R',(.190,-.179,1.081),(.233,-.222,1.109))
band('Character_Historian_PouchAnchor_0',(-.11,-.18,1.08),(-.11,-.222,1.085),.02)
band('Character_Historian_PouchAnchor_1',(-.18,-.16,1.08),(-.18,-.205,1.085),.018)
bpy.ops.object.select_all(action='DESELECT')
objects=[o for o in bpy.context.scene.objects if o.type=='MESH' and o.name.startswith('Character_Historian_')]
for o in objects:
 assert o.parent==rig
 o.select_set(True)
rig.select_set(True);bpy.context.view_layer.objects.active=rig
bpy.ops.file.pack_all();bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(P/'historian-v2.blend'))
bpy.ops.export_scene.gltf(filepath=str(P/'historian-v2.glb'),export_format='GLB',use_selection=True,export_animations=False,export_yup=True)
print('V2 candidate',len(objects),flush=True)
