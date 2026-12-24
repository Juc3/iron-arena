"""Research experiment: sample pose-specific sleeve correctives with inverse LBS.
Not an actual outfit, no game files written. Negative results retained.
"""
import bpy,json,pathlib,math,collections
from mathutils import Vector,Quaternion,Matrix
from mathutils.bvhtree import BVHTree
root=pathlib.Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(root/'modular-body-probe.glb'))
rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
body=bpy.data.objects['BaseBody'];cloth=bpy.data.objects['SoftSleeve'];bone=rig.pose.bones['lowerarm_l'];bone.rotation_mode='QUATERNION'
def geom(o):
 e=o.evaluated_get(bpy.context.evaluated_depsgraph_get());me=e.data;me.calc_loop_triangles()
 return [e.matrix_world@v.co for v in me.vertices],[tuple(t.vertices) for t in me.loop_triangles]
def setpose(deg):
 bone.rotation_quaternion=Quaternion((1,0,0),math.radians(deg));bpy.context.view_layer.update()
def audit(btree,pv,pf):
 p=BVHTree.FromPolygons(pv,pf,all_triangles=True);ov=btree.overlap(p)
 signed=[]
 for v in pv:
  loc,n,idx,dist=btree.find_nearest(v)
  signed.append((v-loc).dot(n))
 return len(ov),sum(x<-1e-5 for x in signed),min(signed)
def blend_mats():
 # derive the world affine matrix of each vertex from its four skin weights 
 r=rig.matrix_world;ri=r.inverted()
 matrices={p.name:r@p.matrix@p.bone.matrix_local.inverted()@ri@cloth.matrix_world for p in rig.pose.bones}
 names={g.index:g.name for g in cloth.vertex_groups}
 out=[]
 for v in cloth.data.vertices:
  m=Matrix(((0,0,0,0),)*4)
  for g in v.groups:m+=matrices[names[g.group]]*g.weight
  out.append(m)
 return out
def solve(btree,pv,pf):
 # Heuristic outward fit of posed patch; target min clearance 6mm.
 p=[q.copy() for q in pv]
 for iteration in range(12):
  for i,v in enumerate(p):
   loc,n,idx,dist=btree.find_nearest(v)
   signed=(v-loc).dot(n)
   if signed<.006:p[i]+=n*(.006-signed)
  tree=BVHTree.FromPolygons(p,pf,all_triangles=True);pairs=btree.overlap(tree)
  if not pairs:break
  trouble={i for _,j in pairs for i in pf[j]}
  for i in trouble:
   loc,n,idx,dist=btree.find_nearest(p[i])
   p[i]+=n*.0015
 return p
keys={};key_scores=[]
for degree in [0,20,40,60,80,100,120]:
 setpose(degree)
 bv,bf=geom(body);pv,pf=geom(cloth)
 b=BVHTree.FromPolygons(bv,bf,all_triangles=True)
 A=blend_mats()
 err=max((a@v.co-p).length for a,v,p in zip(A,cloth.data.vertices,pv))
 assert err<1e-5,err
 desired=solve(b,pv,pf)
 corr=[a.to_3x3().inverted_safe()@(n-o) for a,n,o in zip(A,desired,pv)]
 # Test rebaking back to original mesh coordinate. This is what glTF morph deltas would store.
 mapped=[a@(v.co+d) for a,v,d in zip(A,cloth.data.vertices,corr)]
 key_scores.append({'deg':degree,'uncorrected':audit(b,pv,pf),'corrected':audit(b,mapped,pf),'inverse_fit_max_error_m':max((n-o).length for n,o in zip(mapped,desired)),'max_rest_delta_m':max(d.length for d in corr)})
 keys[degree]=corr
# Stress all angles including held-out midpoints, linear interpolation between correction targets.
reports=[]
for degree in range(0,121,5):
 setpose(degree);bv,bf=geom(body);pv,pf=geom(cloth);b=BVHTree.FromPolygons(bv,bf,all_triangles=True);A=blend_mats()
 lo=max(k for k in keys if k<=degree);hi=min(k for k in keys if k>=degree);t=(degree-lo)/(hi-lo) if hi!=lo else 0
 corrections=[a.lerp(c,t) for a,c in zip(keys[lo],keys[hi])]
 mapped=[a@(v.co+d) for a,v,d in zip(A,cloth.data.vertices,corrections)]
 reports.append({'degree':degree,'before':audit(b,pv,pf),'after':audit(b,mapped,pf)})
report={'training_keys':key_scores,'heldout_sweep':reports,'note':'Research-only nearest-surface heuristic + per-vertex inverse linear blend; not an authored garment and not deployed. BVH overlaps and signed nearest normal tests not sufficient to prove global containment. Hard cases should be re-authored, not inflated.'}
(root/'corrective-probe.json').write_text(json.dumps(report,indent=2))
print('KEYS',key_scores,flush=True);print('SWEEP',reports,flush=True)
