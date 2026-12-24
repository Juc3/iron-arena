"""Measure actual morphed MPFB body self-overlap. Synthetic diagnostic only."""
import bpy,pathlib,json,math,collections
from mathutils import Vector,Quaternion
from mathutils.bvhtree import BVHTree
root=pathlib.Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(root/'mpfb-old-male-rig-probe.glb'))
rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
body=next(o for o in bpy.context.scene.objects if o.type=='MESH')
eb=rig.pose.bones['lowerarm_l'];ub=rig.pose.bones['upperarm_l'];eb.rotation_mode='QUATERNION';ub.rotation_mode='QUATERNION'
# Weld UV seams by identical rest location for adjacency exclusion.
body.data.calc_loop_triangles();tris=[tuple(t.vertices) for t in body.data.loop_triangles];keymap={};canonical=[]
for v in body.data.vertices:
 key=tuple(round(x,7) for x in v.co);canonical.append(keymap.setdefault(key,len(keymap)))
triids=[set(canonical[i] for i in t) for t in tris]
# Use actual world joint location to identify local elbow region, not a torso collision.
elbow=rig.matrix_world@eb.head
region=set()
for i,t in enumerate(tris):
 c=sum((body.matrix_world@body.data.vertices[k].co for k in t),Vector())/3
 if (c-elbow).length<.165:region.add(i)
def geom():
 bpy.context.view_layer.update();o=body.evaluated_get(bpy.context.evaluated_depsgraph_get());d=o.data;d.calc_loop_triangles()
 vs=[o.matrix_world@v.co for v in d.vertices]
 tree=BVHTree.FromPolygons(vs,tris,all_triangles=True)
 pairs=[(i,j) for i,j in tree.overlap(tree) if i<j and triids[i].isdisjoint(triids[j])]
 return len(pairs),sum(i in region and j in region for i,j in pairs),sum((i in region)!=(j in region) for i,j in pairs)
# Real anatomical elbow angle: zero = straight, calculate from the actual bones.
def angle():
 a=(ub.tail-ub.head).normalized();b=(eb.tail-eb.head).normalized()
 return math.degrees(a.angle(b))
res=[]
for lift in [0,20,40]:
 for bend in range(-45,91,15):
  ub.rotation_quaternion=Quaternion((0,0,1),math.radians(lift));eb.rotation_quaternion=Quaternion((1,0,0),math.radians(bend))
  bpy.context.view_layer.update()
  all_,local,cross=geom()
  res.append({'upperarm_local_rotation_deg':lift,'elbow_local_rotation_deg':bend,'anatomical_elbow_angle_deg':angle(),'all_nonadjacent_selfpairs':all_,'elbow_region_selfpairs':local,'elbow_crossregion_selfpairs':cross})
print('SURFACE',json.dumps(res),flush=True)
(root/'body-pose-surface.json').write_text(json.dumps({'tests':res,'welded_vertices':len(keymap),'region_triangles':len(region),'note':'UV seam adjacency excluded; not a full collision/production animation proof; synthetic local rotations; upper arm rotation is just a diagnostic, not an authored pose.'},indent=2))
