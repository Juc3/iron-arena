import bpy,math,json,numpy as np
from pathlib import Path
from mathutils import Vector,Quaternion,Matrix
from mathutils.bvhtree import BVHTree
P=Path(__file__).parent;rig=bpy.data.objects['MarshalStudio53Rig']
def ev(o):
 e=o.evaluated_get(bpy.context.evaluated_depsgraph_get());m=e.to_mesh();m.calc_loop_triangles();v=[e.matrix_world@x.co for x in m.vertices];f=[tuple(t.vertices) for t in m.loop_triangles];e.to_mesh_clear();return v,f
def bv(o):
 v,f=ev(o);return BVHTree.FromPolygons(v,f,all_triangles=True)
body=bv(bpy.data.objects['Body_Inspection']);cloth=bv(bpy.data.objects['Garment_Trousers'])
gambeson=bv(bpy.data.objects['Garment_Tunic'])
reports={}
for side,sign in [('L',1),('R',-1)]:
 o=bpy.data.objects['Armor_Lower_Tasset_'+side];v,f=ev(o)
 options=[]
 for dy in (0,.008,.014,.020,.026,.032):
  for dx in (0,.006,.012,.018):
   if dy==0 and dx==0 or dy>0:
    shift=Vector((sign*dx,-dy,0));vv=[p+shift for p in v];b=BVHTree.FromPolygons(vv,f,all_triangles=True)
    c=len(b.overlap(body));q=len(b.overlap(cloth));ta=len(b.overlap(gambeson))
    options.append((c,q+ta,dy+dx*.8,dy,dx,q,ta))
 options.sort(key=lambda x:(x[0]>0,x[0],x[1]>1,x[1],x[2]));best=options[0]
 _,_,_,dy,dx,_,_=best
 for p in o.data.vertices:
  p.co.x+=sign*dx;p.co.y-=dy
  # upper 45 mm transitions to pelvis beneath the fauld. Avoid colliding with belt on deep flex.
  z=p.co.z;t=max(0,min(1,(z-.919)/.052));t=t*t*(3-2*t)*.72
  if t>0:
   thigh=o.vertex_groups.get('thigh_'+side.lower());pel=o.vertex_groups.get('pelvis') or o.vertex_groups.new(name='pelvis')
   thigh.add([p.index],1-t,'REPLACE');pel.add([p.index],t,'REPLACE')
 reports[o.name]={'body_pairs':best[0],'cloth_pairs':best[5],'tunic_pairs':best[6],'shift_mm':(round(dx*1000),round(dy*1000)),'top_blended_with_pelvis':True,'options':options}
# Raise the lower edge of pelvis-fixed fauld 16mm progressively and shift slightly forward to accommodate thigh flex.
o=bpy.data.objects['Armor_Lower_Fauld_Center']
for v in o.data.vertices:
 t=max(0,min(1,(1.016-v.co.z)/.06));v.co.z+=.012*t*t;v.co.y-=.010
(P/'fit-options-v4.json').write_text(json.dumps(reports,indent=2))
bpy.context.view_layer.update();bpy.ops.wm.save_as_mainfile(filepath=str(P/'lower-v4-fit.blend'))
