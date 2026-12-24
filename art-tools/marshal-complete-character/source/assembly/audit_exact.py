import json,struct,pathlib,hashlib,sys
import numpy as np
P=pathlib.Path(__file__).resolve().parent
def load(path):
 f=path.open('rb');f.read(12);n,t=struct.unpack('<II',f.read(8));j=json.loads(f.read(n));n,t=struct.unpack('<II',f.read(8));bin=f.read(n);return j,bin
def inverse(j,bin,s):
 a=j['accessors'][s['inverseBindMatrices']];v=j['bufferViews'][a['bufferView']];i=v.get('byteOffset',0)+a.get('byteOffset',0);return np.frombuffer(bin,dtype='<f4',count=a['count']*16,offset=i).reshape(-1,16)
def skinmap(j,bin):
 s=j['skins'][0];ib=inverse(j,bin,s);return {j['nodes'][n]['name']:ib[i] for i,n in enumerate(s['joints'])}
src=P.parent/'marshal-body-v8-assembly/marshal-armored-v8.glb';path=P/'marshal-complete-v9.glb'
a,ba=load(src);b,bb=load(path)
assert len(b['skins'])==1
am=skinmap(a,ba);bm=skinmap(b,bb);assert am.keys()==bm.keys()
err=max(float(np.max(np.abs(am[k]-bm[k])))for k in am)
assert err<1e-7
nodes=[x for x in b['nodes'] if 'mesh' in x]
assert all(x.get('skin')==0 for x in nodes)
man=json.loads((P/'assembly-manifest.json').read_text())
expected=man['bodyNodes']+man['clothedBodyNodes']+man['eyeNodes']+[n for m in man['modules'] for n in m['meshNodes']]
assert set(expected)==set(x['name'] for x in nodes)
report={'joints':len(am),'skin_count':len(b['skins']),'mesh_nodes':len(nodes),'inverse_bind_max_abs_error':err,'manifest_matches_mesh_nodes':True,'body_nodes':man['bodyNodes'],'clothed_body_nodes':man['clothedBodyNodes'],'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'authoring_sha256':hashlib.sha256((P/'marshal-complete-v9.blend').read_bytes()).hexdigest()}
(P/'exact-skin-audit.json').write_text(json.dumps(report,indent=2));print(report)
