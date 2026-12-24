"""Read-only probe, not an implemented corrective. Test rigid bind-space offsets on V8 approved armor."""
import pathlib,sys,json
P=pathlib.Path(__file__).resolve().parent;root=P.parent
# use exact same anatomical pose definitions as independent audit; exclude its full audit loop.
script=(root/'marshal-body-v8-audit/audit_armor.py').read_text().split('def skin_stats(o):')[0]
sys.argv=['probe','--',str(root/'marshal-body-v8-assembly/marshal-armored-v8.glb'),str(P/'pose-probe')]
exec(compile(script,'audit_pose_definitions','exec'))
import numpy as np,itertools
targets=['Armor_Torso_Breastplate','Armor_Lower_Fauld_Center','Armor_Lower_Tasset_L','Armor_Lower_Tasset_R']
neighbors=['Body_Inspection','Garment_Tunic','Garment_Trousers','Marshal_Regalia_Belt_Main','Armor_Torso_Fauld_F_0','Armor_Torso_Fauld_F_1','Armor_Lower_Fauld_Center','Armor_Lower_Tasset_L','Armor_Lower_Tasset_R','Armor_Lower_Cuisse_L','Armor_Lower_Cuisse_R']
objs={n:bpy.data.objects[n] for n in set(targets+neighbors)}
def tris(o):o.data.calc_loop_triangles();return np.array([tuple(t.vertices) for t in o.data.loop_triangles])
faces={n:tris(o) for n,o in objs.items()}
def pose_arrays(k):
 apply(k);dg=bpy.context.evaluated_depsgraph_get();V={};M={}
 for n,o in objs.items():
  ev=o.evaluated_get(dg);V[n]=np.array([ev.matrix_world@v.co for v in ev.data.vertices])
  # imported mesh world transform includes rig transform; convert bind offset into posed world via exact weighted bone matrices.
  if n not in targets:continue
  group={g.index:g.name for g in o.vertex_groups};vmat=np.zeros((len(o.data.vertices),3,3))
  for v in o.data.vertices:
   for g in v.groups:
    b=pb[group[g.group]]
    transform=(rig.matrix_world@b.matrix@b.bone.matrix_local.inverted()).to_3x3()
    vmat[v.index]+=np.array(transform)*g.weight
  M[n]=vmat
 return V,M
report={'note':'Diagnostic only, no mesh modifies. Candidate offset rigid translation in local bind space; actual game activation and full cross-layer audit required.'}
for pose in ['viewer_crouch','crouch','viewer_stride']:
 V,M=pose_arrays(pose);trees={n:BVHTree.FromPolygons(v.tolist(),faces[n].tolist(),all_triangles=True) for n,v in V.items()}
 d={}
 for n in targets:
  base=trees[n]
  others=[x for x in neighbors if x!=n]
  baseline={x:len(base.overlap(trees[x])) for x in others}
  candidates=[]
  sign=1 if n.endswith('_L') else -1 if n.endswith('_R') else 0
  for dy,dx,dz in itertools.product([0,.005,.010,.015,.020,.025,.030],[0,.005,.010,.015] if sign else [0],[0,.005,.010]):
   offset=np.array([dx*sign,-dy,dz])
   v=V[n]+np.einsum('vij,j->vi',M[n],offset)
   tree=BVHTree.FromPolygons(v.tolist(),faces[n].tolist(),all_triangles=True)
   overlaps={x:len(tree.overlap(trees[x])) for x in others}
   # Body/cloth count prioritized; protect adjacent rigid armor from new contacts.
   body_count=overlaps['Body_Inspection'];cloth=overlaps['Garment_Tunic']+overlaps['Garment_Trousers']
   hard=sum(v for x,v in overlaps.items()if x.startswith('Armor_'))
   candidates.append({'delta':offset.tolist(),'body':body_count,'cloth':cloth,'hard':hard,'overlaps':overlaps,'cost':body_count*10+cloth*2+hard})
  d[n]={'baseline':baseline,'best':sorted(candidates,key=lambda c:(c['cost'],sum(abs(x)for x in c['delta'])))[:3]}
  print(pose,n,baseline,d[n]['best'][0],flush=True)
 report[pose]=d
(P/'pose-clearance-probe.json').write_text(json.dumps(report,indent=2))
