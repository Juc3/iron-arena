import bpy, numpy as np, json
from mathutils.bvhtree import BVHTree
from mathutils import Vector
from pathlib import Path
P=Path(__file__).parent;body=bpy.data.objects['Marshal_Studio_ContinuousAnatomy'];rig=bpy.data.objects['MarshalStudio53Rig']
obs=[o for o in bpy.data.objects if o.name.startswith('Marshal_Regalia_')]
def evalmesh(o):
 d=bpy.context.evaluated_depsgraph_get(); e=o.evaluated_get(d);m=e.to_mesh();m.calc_loop_triangles();v=[e.matrix_world@p.co for p in m.vertices];f=[list(t.vertices) for t in m.loop_triangles];e.to_mesh_clear();return v,f
def test():
 v,f=evalmesh(body);b=BVHTree.FromPolygons(v,f,all_triangles=True)
 report={}
 for ob in obs:
  vv,ff=evalmesh(ob)
  # approximate signed closest-surface depth; negative indicates geometry within skin.
  distances=[]
  for p in vv:
   q,n,idx,d=b.find_nearest(p)
   distances.append((p-q).dot(n))
  ds=np.asarray(distances)
  b2=BVHTree.FromPolygons(vv,ff,all_triangles=True)
  report[ob.name]={'inside_beyond_3mm':int((ds<-.003).sum()),'inside_beyond_10mm':int((ds<-.010).sum()),'minSignedM':float(ds.min()),'overlap_triangle_pairs':len(b.overlap(b2))}
 return report
reports={'bind':test()}
for b in rig.pose.bones:
 b.rotation_mode='XYZ'
rig.pose.bones['thigh_l'].rotation_euler.x=-.42;rig.pose.bones['calf_l'].rotation_euler.x=.55;rig.pose.bones['foot_l'].rotation_euler.x=-.26;rig.pose.bones['thigh_r'].rotation_euler.x=.4;rig.pose.bones['calf_r'].rotation_euler.x=.18;rig.pose.bones['spine_02'].rotation_euler.y=.10
bpy.context.view_layer.update();reports['testStride']=test()
(P/'clearance.json').write_text(json.dumps(reports,indent=2))
