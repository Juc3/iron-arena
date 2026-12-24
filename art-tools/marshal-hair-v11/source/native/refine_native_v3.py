"""V3 offsets: modest front volume (4-6mm), longer staggered lateral/behind-ear/nape locks.
Use V2 guide/data order. Shared JSON output for mesh derivative; native source independently editable.
"""
from pathlib import Path
import math,json,sys
root=Path(__file__).resolve().parent
guides=json.loads((root/'guide-locks-v2.json').read_text())
def sm(t): t=max(0,min(1,t));return t*t*(3-2*t)
def displacement(g,j,p,t):
 z=g['zone'];s=1 if g['a']>=0 else -1;v=.7+.3*math.sin(j*2.41)
 if z=='foundation':return 0.,0.,0.
 if z in ('forelock','crown'):
  # Only the already-supported lock apex, not the whole path. Avoid daylight.
  return s*.0015*math.sin(math.pi*t),.002*math.sin(math.pi*t),(.003+.003*v)*math.sin(math.pi*t)**2
 if z in ('temple','occipital','nape'):
  mid=math.sin(math.pi*t);end=sm((t-.42)/.58)
  # Individual ends vary in length. Curve ends break gently away from the ear and hang at nape.
  return s*(.0035+.003*v)*mid+s*.004*end*v, .003*mid+(.006+.007*v)*end, max(1.604-p[2],-(.012+.018*v)*end)
 return 0.,0.,0.
new=[]
for j,g in enumerate(guides):
 gg=dict(g);N=len(g['points']);gg['points']=[[p[k]+displacement(g,j,p,i/(N-1))[k] for k in range(3)] for i,p in enumerate(g['points'])];new.append(gg)
(root/'guide-locks-v3.json').write_text(json.dumps(new,indent=1));print('V3 guides ready',len(new),flush=True)
if '--guides-only' in sys.argv:sys.exit()
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
bpy.ops.wm.open_mainfile(filepath=str(root/'marshal-native-v11-v2-anchored.blend'),use_scripts=False)
head=bpy.data.objects['V10_HeadB_ElderDonor'];verts=[head.matrix_world@v.co for v in head.data.vertices]
tree=BVHTree.FromPolygons(verts,[tuple(p.vertices) for p in head.data.polygons])
for name in ('V11_PRIMARY_GUIDES_editable','V11_NATIVE_CURVES_SILVER_GROOM'):
 ob=bpy.data.objects[name];c=ob.data;offsets=[o.value for o in c.curve_offset_data];pos=c.position_data
 count=0
 for j,g in enumerate(guides):
  n=1 if name=='V11_PRIMARY_GUIDES_editable' else (120 if g['layer']=='coverage' else 250)
  for i in range(count,count+n):
   start,end=offsets[i],offsets[i+1]
   for k in range(start+1,end):
    t=(k-start)/(end-start-1);p=Vector(pos[k].vector);dv=Vector(displacement(g,j,p,t));v=p+dv
    q,normal,*_=tree.find_nearest(v)
    if (v-q).dot(normal)<.000060:v=q+normal*.000060
    pos[k].vector=v
  count+=n
 assert count==len(c.curves)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'marshal-native-v11-v3-anchored.blend'),compress=True)
