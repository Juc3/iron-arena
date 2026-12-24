import bpy,json,pathlib,math
from mathutils import Vector,Quaternion
from mathutils.bvhtree import BVHTree
root=pathlib.Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(root/'modular-body-probe.glb'))
rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
body=bpy.data.objects['BaseBody'];patch=bpy.data.objects['SoftSleeve']
bone=rig.pose.bones['lowerarm_l'];bone.rotation_mode='QUATERNION';reports=[]
def geom(o):
 e=o.evaluated_get(bpy.context.evaluated_depsgraph_get());me=e.data;me.calc_loop_triangles()
 return [e.matrix_world@v.co for v in me.vertices],[tuple(t.vertices) for t in me.loop_triangles]
for step in range(25):
 bone.rotation_quaternion=Quaternion((1,0,0),step*math.pi/36);bpy.context.view_layer.update()
 bv,bf=geom(body);pv,pf=geom(patch)
 b=BVHTree.FromPolygons(bv,bf,all_triangles=True);p=BVHTree.FromPolygons(pv,pf,all_triangles=True)
 overlap=b.overlap(p)
 neg=0;minsigned=1e9;maxsigned=-1e9
 for v in pv:
  loc,n,idx,dist=b.find_nearest(v)
  if loc is None:continue
  signed=(v-loc).dot(n)
  minsigned=min(minsigned,signed);maxsigned=max(maxsigned,signed)
  if signed<-1e-5:neg+=1
 reports.append({'degrees':step*5,'overlapping_triangle_pairs':len(overlap),'negative_nearest_normal_vertex_count':neg,'min_signed_nearest_normal_m':minsigned,'max_signed_nearest_normal_m':maxsigned})
(root/'modular-overlap-probe.json').write_text(json.dumps({'samples':reports,'note':'BVH overlap and nearest surface normal heuristic on one diagnostic sleeve patch; not full collision/closed mesh containment proof.'},indent=2))
print('OVERLAP', [(r['degrees'],r['overlapping_triangle_pairs'],r['negative_nearest_normal_vertex_count'],round(r['min_signed_nearest_normal_m'],5)) for r in reports])
