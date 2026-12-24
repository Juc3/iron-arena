import bpy,json
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from pathlib import Path
P=Path(__file__).parent;report={}
def ev(o):
 e=o.evaluated_get(bpy.context.evaluated_depsgraph_get());m=e.to_mesh();m.calc_loop_triangles();v=[e.matrix_world@x.co for x in m.vertices];f=[tuple(t.vertices) for t in m.loop_triangles];e.to_mesh_clear();return v,f
for side in ['L','R']:
 boot=bpy.data.objects['Marshal_Regalia_Boots_Upper_'+side];v,f=ev(boot);bv=BVHTree.FromPolygons(v,f,all_triangles=True)
 obs=[o for o in bpy.data.objects if o.name.startswith('Armor_Lower_Sabaton_') and o.name.endswith('_'+side)]
 data={o.name:ev(o) for o in obs}
 options=[]
 for dz in [0,.003,.006,.009,.012,.015,.018,.022,.026]:
  p={}
  for n,(vs,fs) in data.items():
   b=BVHTree.FromPolygons([x+Vector((0,0,dz)) for x in vs],fs,all_triangles=True);p[n]=len(bv.overlap(b))
  options.append((sum(p.values()),dz,p))
 # prioritize smallest shift with zero contacts but allow mild hidden enclosure if zero requires >15mm
 best=min(options,key=lambda x:(x[0]>0,x[0],x[1]))
 for o in obs:
  for p in o.data.vertices:p.co.z+=best[1]
 report[side]={'selected_shift_mm':best[1]*1000,'remaining_pairs':best[0],'options':options}
(P/'toe-fit-options.json').write_text(json.dumps(report,indent=2))
bpy.context.view_layer.update();bpy.ops.wm.save_as_mainfile(filepath=str(P/'lower-v4-final.blend'))
