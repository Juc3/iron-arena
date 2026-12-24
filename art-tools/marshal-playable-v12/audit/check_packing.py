"""Independent binary/source-range, provenance, materials, skin and morph audit."""
import sys,pathlib,hashlib,json,collections,copy,numpy as np
from functools import lru_cache
P=pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0,str(P/'marshal-body-v11-audit'))
from check_candidate import Asset,D,C
x=Asset(P/'marshal-body-v12-assembly/marshal-complete-v12.glb'); y=Asset(P/'marshal-body-v12-game-research/marshal-runtime-packed.glb')
r=json.loads((P/'marshal-body-v12-game-research/marshal-runtime-packed.report.json').read_text())
m=json.loads((P/'marshal-body-v12-game-research/marshal-armor-controls.json').read_text())
def nodes(a): return {n['name']:(i,n,a.j['meshes'][n['mesh']]) for i,n in enumerate(a.nodes) if 'mesh' in n}
X,Y=nodes(x),nodes(y)
def accessor_raw(a,i):
 d=a.j['accessors'][i]; data=copy.deepcopy(d)
 def get(k):
  v=a.j['bufferViews'][k];off=v.get('byteOffset',0);return {k:z for k,z in v.items()if k not in ('buffer','byteOffset')},hashlib.sha256(a.b[off:off+v['byteLength']]).hexdigest()
 if 'bufferView'in data:data['bufferView']=get(data['bufferView'])
 if 'sparse'in data:
  for k in ('indices','values'):data['sparse'][k]['bufferView']=get(data['sparse'][k]['bufferView'])
 return data
@lru_cache(maxsize=None)
def mat(a,i):
 def visit(o,p=''):
  if isinstance(o,list):return [visit(v)for v in o]
  if not isinstance(o,dict):return o
  out={}
  for k,v in o.items():
   if k=='index'and p.lower().endswith('texture'):
    t=a.j['textures'][v];im=a.j['images'][t['source']];b=a.j['bufferViews'][im['bufferView']];s=b.get('byteOffset',0);out[k]={'texture':{k:z for k,z in t.items()if k not in ('name','source','sampler')},'image':hashlib.sha256(a.b[s:s+b['byteLength']]).hexdigest(),'image_mime':im.get('mimeType'),'sampler':a.j['samplers'][t['sampler']]if 'sampler'in t else {}}
   else:out[k]=visit(v,k)
  return out
 return visit(a.j['materials'][i])
src=collections.Counter((k,i)for k,(_,n,mesh)in X.items()if k!='Body_Inspection'for i,p in enumerate(mesh['primitives']))
seen=collections.Counter();slice_checks=0;positions={};range_ids={};controls={}
for name,b in r['batches'].items():
 yi,yn,ym=Y[name];assert len(ym['primitives'])==1
 q=ym['primitives'][0];nv=y.j['accessors'][q['attributes']['POSITION']]['count'];ni=y.j['accessors'][q['indices']]['count']
 at={k:y.accessor(v,False)for k,v in q['attributes'].items()}; ix=y.accessor(q['indices'],False).reshape(-1)
 vnext=inext=0
 for sr in b['sourceRanges']:
  k=sr['node'];j=sr['sourcePrimitive'];seen[(k,j)]+=1;xi,xn,xm=X[k];p=xm['primitives'][j];vs=sr['vertexStart'];vc=sr['vertexCount'];ii=sr['indexStart'];ic=sr['indexCount']
  assert (vs,ii)==(vnext,inext);vnext+=vc;inext+=ic
  assert set(at)==set(p['attributes']);assert p.get('mode',4)==q.get('mode',4)==4
  assert mat(x,p['material'])==mat(y,q['material']);assert np.array_equal(x.world[xi],y.world[yi])
  for ak,av in p['attributes'].items():
   s=x.accessor(av,False);t=at[ak][vs:vs+vc]
   assert s.shape==t.shape and s.dtype==t.dtype and s.tobytes()==t.tobytes(),(k,ak)
   slice_checks+=1
  a=x.accessor(p['indices'],False).reshape(-1).astype('i8');z=ix[ii:ii+ic].astype('i8')-vs
  assert np.array_equal(a,z)and a.min()>=0 and a.max()<vc
  slice_checks+=1
  key=(name,vs,vc,ii,ic);assert key not in range_ids;range_ids[key]=k
  positions[key]=at['POSITION'][vs:vs+vc]
 assert (vnext,inext)==(nv,ni)
# Verify morphing retained nodes against complete source primitive bytes, incl. sparse buffers
morph_nodes={}
for name in set(Y)-set(r['batches']):
 ai,an,am=X[name];bi,bn,bm=Y[name];assert np.array_equal(x.world[ai],y.world[bi]);assert am.get('extras')==bm.get('extras');assert am.get('weights')==bm.get('weights');assert len(am['primitives'])==len(bm['primitives'])
 for i,(p,q)in enumerate(zip(am['primitives'],bm['primitives'])):
  seen[(name,i)]+=1;assert mat(x,p['material'])==mat(y,q['material']);assert set(p['attributes'])==set(q['attributes']);assert accessor_raw(x,p['indices'])==accessor_raw(y,q['indices'])
  for k in p['attributes']:assert accessor_raw(x,p['attributes'][k])==accessor_raw(y,q['attributes'][k])
  assert len(p['targets'])==len(q['targets'])
  for u,v in zip(p['targets'],q['targets']):
   assert set(u)==set(v)
   for key in u:assert accessor_raw(x,u[key])==accessor_raw(y,v[key])
 morph_nodes[name]=am.get('extras',{}).get('targetNames')
assert seen==src,(src-seen,seen-src)
assert len(y.j['skins'])==len(x.j['skins'])==1
xa=x.jointinfo(x.j['skins'][0]);ya=y.jointinfo(y.j['skins'][0]);assert list(xa)==list(ya)and len(xa)==53
for k in xa:
 assert xa[k]['parent']==ya[k]['parent'] and np.array_equal(xa[k]['world'],ya[k]['world'])and np.array_equal(xa[k]['ibm'],ya[k]['ibm'])
assert m['packedSha256']==hashlib.sha256(y.raw).hexdigest()and m['sourceSha256']==hashlib.sha256(x.raw).hexdigest()
# Every slider range references exclusively the original piece and exactly covers that piece.
controlled=set()
for name,p in m['pieces'].items():
 expected={k for k,v in range_ids.items()if v==name}
 actual={(z['batch'],z['vertexStart'],z['vertexCount'],z['indexStart'],z['indexCount'])for z in p['ranges']}
 assert expected==actual and expected and not controlled.intersection(actual);controlled|=actual
 a=np.concatenate([positions[k]for k in expected]);lo=a.min(0);hi=a.max(0)
 assert np.allclose(lo,p['boundsMin'],rtol=0,atol=1e-7) and np.allclose(hi,p['boundsMax'],rtol=0,atol=1e-7) and np.allclose((lo+hi)/2,p['piecePivot'],rtol=0,atol=1e-7)
 assert p['group'] in m['groups'] and name in m['groups'][p['group']]['pieces']
for group,g in m['groups'].items():
 expected={n for n,p in m['pieces'].items()if p['group']==group};assert set(g['pieces'])==expected
 lo=np.min([m['pieces'][n]['boundsMin']for n in expected],axis=0);hi=np.max([m['pieces'][n]['boundsMax']for n in expected],axis=0)
 assert np.allclose((lo+hi)/2,g['groupPivot'],rtol=0,atol=1e-7)
tri=lambda a:sum(a.j['accessors'][p['indices']]['count']//3 for i,n,o in nodes(a).values()for p in o['primitives'])
out={'source_sha256':hashlib.sha256(x.raw).hexdigest(),'packed_sha256':hashlib.sha256(y.raw).hexdigest(),'all_visible_source_primitives_covered_once':len(seen),'exact_binary_slice_checks':slice_checks,'morph_nodes_exact':morph_nodes,'joint_names_hierarchy_world_bind_exact':53,'visible_triangles':tri(y),'source_triangles':tri(x),'removed_hidden_triangles':tri(x)-tri(y),'packed_primitives':sum(len(p[2]['primitives'])for p in Y.values()),'group_count':len(m['groups']),'piece_count':len(m['pieces']),'slider_source_ranges_checked':len(controlled),'slider_vertex_count':sum(k[2]for k in controlled),'slider_groups':sorted(m['groups']),'controlled_piece_names':sorted(m['pieces']),'uncontrolled_names':sorted(set(X)-set(m['pieces']))}
pathlib.Path(__file__).with_name('packing-independent.json').write_text(json.dumps(out,indent=2));print(json.dumps({k:v for k,v in out.items()if k not in ('controlled_piece_names','uncontrolled_names')},indent=2))
