import bpy,sys
from mathutils.bvhtree import BVHTree
bpy.ops.object.select_all(action="SELECT");bpy.ops.object.delete(use_global=False)
bpy.context.scene.render.fps=30
bpy.ops.import_scene.gltf(filepath=sys.argv[sys.argv.index("--")+1])
objects=bpy.data.objects
s=bpy.context.scene
def parts(name):return [o for o in objects[name].children if o.type=='MESH']
def bvh(nodes):
 v=[];f=[]
 for o in nodes:
  i=len(v);v.extend(o.matrix_world@p.co for p in o.data.vertices)
  o.data.calc_loop_triangles()
  f.extend(tuple(x+i for x in q.vertices) for q in o.data.loop_triangles)
 return BVHTree.FromPolygons(v,f,all_triangles=True)
checks={k:[] for k in ['Helmet','Chest','Pelvis']}
for tick in range(71):
 frame=1+tick/2
 s.frame_set(int(frame),subframe=frame%1);bpy.context.view_layer.update()
 w=bvh(parts('Weapon'))
 for k in checks:
  o=w.overlap(bvh(parts(k)))
  if o:checks[k].append((frame,len(o)))
print('COLLISION',checks);assert not any(checks.values())
