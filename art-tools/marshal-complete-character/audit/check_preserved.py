"""Compare V8 canonical full character skeleton, below-neck body signatures, all accepted armor and other unchanged mesh basis weights. GLTF vertex Y is Blender Z/up."""
import sys, pathlib,json,hashlib
# Import only parsing definitions, not executable cli tail.
ns={};code=pathlib.Path(__file__).with_name('check_bind_contract.py').read_text();exec(code[:code.index('A=process(sys.argv[1])')],ns)
import numpy as np
from scipy.spatial import cKDTree
read,acc=ns['read'],ns['acc']
def nodes(p):
 data,j,b=read(p);r={}
 for k,n in enumerate(j['nodes']):
  if 'mesh' not in n:continue
  m=j['meshes'][n['mesh']];rows=[];ps=[];ts=0;targets=[]
  names=[j['nodes'][i]['name'] for i in j['skins'][n['skin']]['joints']] if 'skin' in n else []
  # Use common canonical alphabetical ordering for 53 joints; retain full sparse normalized weights.
  order={x:i for i,x in enumerate(sorted(names))}
  for pr in m['primitives']:
   a=pr['attributes'];x=acc(j,b,a['POSITION']);ps.append(x);ts+=j['accessors'][pr['indices']]['count']//3 if 'indices' in pr else len(x)//3
   w=np.zeros((len(x),len(names)),np.float32)
   if names:
    idx=acc(j,b,a['JOINTS_0']);wg=acc(j,b,a['WEIGHTS_0']);info=j['accessors'][a['WEIGHTS_0']];wg=wg.astype(np.float32)
    if info.get('normalized') and info['componentType']!=5126:wg/=np.iinfo(ns['D'][info['componentType']]).max
    ii=np.array([order[i] for i in names])[idx];w[np.arange(len(x))[:,None],ii]+=wg
   # Retain duplicate position signatures if genuinely differently weighted, eliminate UV duplicates.
   rows.append(np.concatenate([x,w],axis=1))
   targets.append(len(pr.get('targets',[])))
  rr=np.unique(np.round(np.concatenate(rows).astype(np.float64),6),axis=0); pp=np.unique(np.round(np.concatenate(ps).astype(np.float64),6),axis=0)
  r[n['name']]={'signature':rr,'pos':pp,'triangles':ts,'target_names':m.get('extras',{}).get('targetNames',[]),'target_counts':targets,'default_weights':n.get('weights',m.get('weights',[])),'skin':n.get('skin')}
 return hashlib.sha256(data).hexdigest(),r
sh,a=nodes(sys.argv[1]);th,b=nodes(sys.argv[2]);out={'source_sha':sh,'target_sha':th,'source_nodes':len(a),'target_nodes':len(b),'missing':sorted(set(a)-set(b)),'added':sorted(set(b)-set(a)),'base_node_checks':{}}
for n,x in a.items():
 if n not in b:continue
 y=b[n];q=cKDTree(y['pos']).query(x['pos'])[0];z=cKDTree(x['pos']).query(y['pos'])[0];same=np.array_equal(x['signature'],y['signature']);out['base_node_checks'][n]={'triangle_count_source':x['triangles'],'triangle_count_target':y['triangles'],'joint_weighted_vertex_signature_exact_1um':bool(same),'source_signature_count':len(x['signature']),'target_signature_count':len(y['signature']),'pos_source_to_target_max_m':float(q.max()),'pos_target_to_source_max_m':float(z.max()),'morph_target_names':y['target_names'],'morph_default_weights':y['default_weights'],'morph_target_counts':y['target_counts']}
out['below_neck_body_checks']={}
for n in ('Body_Inspection','Body_ClothedSkin'):
 if n not in a or n not in b:continue
 x,y=a[n],b[n]; checks={}
 for z in [1.40,1.45,1.50,1.53,1.55,1.57,1.585,1.60,1.62,1.65]:
  rr=x['signature'][x['signature'][:,1]<z];ss=y['signature'][y['signature'][:,1]<z];p=x['pos'][x['pos'][:,1]<z];q=y['pos'][y['pos'][:,1]<z]
  d1=cKDTree(q).query(p)[0];d2=cKDTree(p).query(q)[0]
  checks[str(z)]={'signature_exact_1um':bool(np.array_equal(rr,ss)),'source_count':len(rr),'candidate_count':len(ss),'source_to_candidate_max_m':float(d1.max()),'candidate_to_source_max_m':float(d2.max()),'source_points_over_0p5mm':int((d1>.0005).sum()),'candidate_points_over_0p5mm':int((d2>.0005).sum())}
 out['below_neck_body_checks'][n]=checks
out['armor_basis_signature_exact_count']=sum(v['joint_weighted_vertex_signature_exact_1um'] for k,v in out['base_node_checks'].items() if k.startswith('Armor_'))
out['armor_source_nodes_count']=sum(k.startswith('Armor_') for k in a)
print(json.dumps(out,indent=2))
if len(sys.argv)>3:pathlib.Path(sys.argv[3]).write_text(json.dumps(out,indent=2))
