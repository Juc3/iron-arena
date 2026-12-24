"""Exact GLB bind contract. Compare joint rest transforms/hierarchy/IBMs and welded body-rest cloud against approved B2."""
import sys,struct,json,pathlib,hashlib
import numpy as np
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation

def read(p):
 data=pathlib.Path(p).read_bytes();n,t=struct.unpack_from('<I4s',data,12);j=json.loads(data[20:20+n]); nb,tb=struct.unpack_from('<I4s',data,20+n);b=data[28+n:28+n+nb];return data,j,b
D={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}; C={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT2':4,'MAT3':9,'MAT4':16}
def acc(j,b,i):
 a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']];dtype=np.dtype(D[a['componentType']]);c=C[a['type']];offset=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',dtype.itemsize*c);return np.ndarray((a['count'],c),dtype=dtype,buffer=b,offset=offset,strides=(stride,dtype.itemsize)).copy()
def transforms(j):
 local=[];parents={c:i for i,n in enumerate(j['nodes']) for c in n.get('children',[])}
 for n in j['nodes']:
  if 'matrix' in n:m=np.array(n['matrix']).reshape(4,4).T
  else:
   m=np.eye(4);m[:3,:3]=Rotation.from_quat(n.get('rotation',[0,0,0,1])).as_matrix()@np.diag(n.get('scale',[1,1,1]));m[:3,3]=n.get('translation',[0,0,0])
  local.append(m)
 world={}
 def g(i):
  if i not in world:world[i]=local[i] if i not in parents else g(parents[i])@local[i]
  return world[i]
 return parents,[g(i) for i,n in enumerate(j['nodes'])]
def process(p):
 data,j,b=read(p);pa,w=transforms(j);names={i:n.get('name',f'node{i}') for i,n in enumerate(j['nodes'])}
 bodyidx=next((i for i,n in enumerate(j['nodes']) if 'continuousanatomy' in n.get('name','').lower() and 'mesh' in n),None)
 if bodyidx is None:bodyidx=max((i for i,n in enumerate(j['nodes']) if 'skin' in n and 'mesh' in n),key=lambda i:sum(j['accessors'][x['attributes']['POSITION']]['count'] for x in j['meshes'][j['nodes'][i]['mesh']]['primitives']))
 n=j['nodes'][bodyidx];s=j['skins'][n['skin']];inds=s['joints'];js=set(inds);ib=acc(j,b,s['inverseBindMatrices']);jsinfo={names[i]:{'ancestor':names[pa[i]] if i in pa and pa[i] in js else None,'world':w[i],'ibm':ib[k]} for k,i in enumerate(inds)}
 # GLTF standard skinned geometry coordinates and IBM share bind frame. Compare mesh-rest points exactly, and no arbitrary transform.
 points=[];tris=0
 for pr in j['meshes'][n['mesh']]['primitives']:
  a=acc(j,b,pr['attributes']['POSITION']);points.append(a);tris+=j['accessors'][pr['indices']]['count']//3 if 'indices' in pr else len(a)//3
 pos=np.concatenate(points);pos=np.unique(np.round(pos.astype(np.float64),6),axis=0)
 return {'sha256':hashlib.sha256(data).hexdigest(),'bodyname':names[bodyidx],'body_points':pos,'body_tris':tris,'joint':jsinfo,'mesh_world':w[bodyidx],'shape_keys':j['meshes'][n['mesh']].get('extras',{}).get('targetNames',[]),'skin_count':len(j.get('skins',[]))}
A=process(sys.argv[1]);B=process(sys.argv[2]); common=A['joint'].keys()&B['joint'].keys()
r={'source_sha256':A['sha256'],'candidate_sha256':B['sha256'],'source_body':A['bodyname'],'candidate_body':B['bodyname'],'bones_source':len(A['joint']),'bones_candidate':len(B['joint']),'candidate_skins':B['skin_count'],'missing_bones':sorted(A['joint'].keys()-B['joint'].keys()),'added_bones':sorted(B['joint'].keys()-A['joint'].keys()),'parent_mismatch':[n for n in sorted(common) if A['joint'][n]['ancestor']!=B['joint'][n]['ancestor']],'max_joint_world_matrix_abs_delta':max(float(np.max(abs(A['joint'][n]['world']-B['joint'][n]['world']))) for n in common),'max_inverse_bind_abs_delta':max(float(np.max(abs(A['joint'][n]['ibm']-B['joint'][n]['ibm']))) for n in common),'max_body_node_world_matrix_abs_delta':float(np.max(abs(A['mesh_world']-B['mesh_world']))),'source_body_triangles':A['body_tris'],'candidate_body_triangles':B['body_tris'],'source_body_welded_1um_points':len(A['body_points']),'candidate_body_welded_1um_points':len(B['body_points']),'candidate_shape_keys':B['shape_keys']}
for k,x,y in [('source_to_candidate',A,B),('candidate_to_source',B,A)]:
 q=cKDTree(y['body_points']).query(x['body_points'])[0];r[k+'_nearest_dist_m']={'median':float(np.median(q)),'p95':float(np.quantile(q,.95)),'max':float(np.max(q)),'over_0p5mm':int((q>.0005).sum())}
out=json.dumps(r,indent=2);print(out)
if len(sys.argv)>3:pathlib.Path(sys.argv[3]).write_text(out)
