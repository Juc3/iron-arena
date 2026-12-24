"""Offline exact V12 neutral-collar/head rotation envelope, raw triangle BVH checks.
Only isolated local head rotation; no motion or armor-size proof. Head/neck weight blend
uses linear skin around real bind head pivot, preserving immutable source geometry."""
import bpy,numpy as np,math,itertools,json,pathlib
from mathutils import Vector,Quaternion
from mathutils.bvhtree import BVHTree
P=pathlib.Path(__file__).resolve().parent
source=P.parent/'marshal-body-v12-assembly/marshal-complete-v12.blend'
bpy.ops.wm.read_factory_settings(use_empty=True)
prefix=('V10_HeadB_ElderDonor','Character_NeckBridge_V12','Character_Hair_V11','Character_Beard_V11','Armor_Torso_Gorget','Armor_Shoulders_Cap','Character_Cloak_ShoulderFold')
with bpy.data.libraries.load(str(source),link=False)as(src,dst):dst.objects=[n for n in src.objects if n.startswith(prefix)]
obs=list(dst.objects)
for o in obs:bpy.context.scene.collection.objects.link(o)
rig=next(m.object for o in obs for m in o.modifiers if m.type=='ARMATURE')
# head bind pivot and orientation as actual source.
head=rig.data.bones['head'];pivot=np.array(head.head_local);rot=head.matrix_local.to_quaternion()
def data(o):
 o.data.calc_loop_triangles();pts=np.array([v.co[:] for v in o.data.vertices],np.float64);f=[tuple(x.vertices) for x in o.data.loop_triangles]
 g=o.vertex_groups.get('head');w=np.array([next((a.weight for a in v.groups if g and a.group==g.index),0.) for v in o.data.vertices])
 return pts,f,w
collar=[];faces=[];lab=[]
for o in obs:
 if not o.name.startswith(('Armor_','Character_Cloak_')):continue
 pts,f,w=data(o);i=len(collar);collar.extend([Vector(p)for p in pts]);faces.extend([tuple(j+i for j in x)for x in f]);lab.extend([o.name]*len(f))
C=BVHTree.FromPolygons(collar,faces,all_triangles=True)
moving=[(o.name,*data(o)) for o in obs if not o.name.startswith(('Armor_','Character_Cloak_'))]
def test(axis,deg):
 ax=rot@Vector(axis);q=Quaternion(ax,math.radians(deg));R=np.array(q.to_matrix());r={}
 for name,p,f,w in moving:
  z=p+w[:,None]*((p-pivot)@R.T +pivot-p)
  A=BVHTree.FromPolygons([Vector(x)for x in z],f,all_triangles=True)
  pairs=A.overlap(C)
  if pairs:r[name]={'pairs':len(pairs),'collars':sorted(set(lab[b]for a,b in pairs))}
 return r
axes=[]
for x in itertools.product([-1,0,1],repeat=3):
 if x!=(0,0,0):axes.append(tuple(np.array(x)/np.linalg.norm(x)))
report={'scope':'neutral collar and fixed neck/spine; 26 local-axis directions per angle; raw triangle pairs conservative, not arbitrary gameplay or altered armor sizes','neutral':test((1,0,0),0),'angles':{}}
for d in [4,6,8,10]:
 cases=[]
 for a in axes:
  r=test(a,d)
  if r:cases.append({'axis':list(a),'contacts':r})
 report['angles'][str(d)]={'cases':len(axes),'failures':len(cases),'contacts':cases}
 print('ANGLE',d,report['angles'][str(d)]['failures'],flush=True)
 (P/'head-envelope.json').write_text(json.dumps(report,indent=2))
print('DONE',flush=True)
