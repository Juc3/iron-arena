"""Attach all native curves to B3 scalp using exact nearest triangle barycentric UV and anchored root."""
import bpy,pathlib,json,math,numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
root=pathlib.Path(__file__).resolve().parent
bpy.ops.wm.open_mainfile(filepath=str(root/'marshal-native-v11-v2.blend'),use_scripts=False)
head=bpy.data.objects['V10_HeadB_ElderDonor'];md=head.data;md.calc_loop_triangles();verts=[head.matrix_world@v.co for v in md.vertices]
tris=[tuple(t.vertices) for t in md.loop_triangles];tree=BVHTree.FromPolygons(verts,tris,all_triangles=True)
uvlayer=md.uv_layers.active;uvs=uvlayer.data
def bary(q,a,b,c):
 v0=b-a;v1=c-a;v2=q-a;dot00=v0.dot(v0);dot01=v0.dot(v1);dot11=v1.dot(v1);dot02=v0.dot(v2);dot12=v1.dot(v2)
 d=dot00*dot11-dot01*dot01
 if abs(d)<1e-18:return 1,0,0
 w1=(dot11*dot02-dot01*dot12)/d;w2=(dot00*dot12-dot01*dot02)/d
 return 1-w1-w2,w1,w2
def smooth(t):t=max(0,min(1,t));return t*t*(3-2*t)
reports={}
for name in ('V11_PRIMARY_GUIDES_editable','V11_NATIVE_CURVES_SILVER_GROOM'):
 ob=bpy.data.objects[name];c=ob.data;offsets=[o.value for o in c.curve_offset_data];pos=c.position_data
 coords=[];maxbefore=0.;maxafter=0.;avg=0.
 for i in range(len(c.curves)):
  start,end=offsets[i],offsets[i+1];old=Vector(pos[start].vector)
  q,n,j,dist=tree.find_nearest(old)
  uv0,uv1,uv2=[uvs[l].uv for l in md.loop_triangles[j].loops]
  a,b,d=[verts[v] for v in tris[j]];w0,w1,w2=bary(q,a,b,d)
  uv=uv0*w0+uv1*w1+uv2*w2;coords.append(tuple(uv))
  new=q+n*.000035
  correction=new-old
  maxbefore=max(maxbefore,dist);avg+=dist
  # Preserve free sweep; taper correction rapidly toward first quarter of curve.
  for k in range(start,end):
   t=(k-start)/max(1,end-start-1)
   p=Vector(pos[k].vector)+correction*(1-smooth(t/.27))
   if k>start:
    q1,n1,j1,d1=tree.find_nearest(p)
    if (p-q1).dot(n1)<.000060:p=q1+n1*.000060
   pos[k].vector=p
  q2,n2,j2,d2=tree.find_nearest(Vector(pos[start].vector));maxafter=max(maxafter,d2)
 c.surface=head;c.surface_uv_map=uvlayer.name
 attr=c.attributes.new('surface_uv_coordinate','FLOAT2','CURVE');attr.data.foreach_set('vector',np.array(coords,dtype=np.float32).reshape(-1))
 ob['scalp_attachment']='B3 mesh nearest triangle UV; roots anchored 35 micrometers above original surface'
 reports[name]={'curve_count':len(c.curves),'max_prior_root_distance_m':maxbefore,'average_prior_root_distance_m':avg/len(c.curves),'max_anchored_root_distance_m':maxafter,'surface_uv_map':uvlayer.name}
bpy.ops.wm.save_as_mainfile(filepath=str(root/'marshal-native-v11-v2-anchored.blend'),compress=True)
(root/'root-attachment-v2-report.json').write_text(json.dumps(reports,indent=2))
print(reports)
