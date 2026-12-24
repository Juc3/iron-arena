"""Byte-exact buffer-view-preserving external GLTF split (no lossy geometry/material changes)."""
import struct, pathlib, json, hashlib
P=pathlib.Path(__file__).resolve().parent;src=P/'marshal-complete-v9.glb';out=P/'split';out.mkdir(exist_ok=True)
raw=src.read_bytes()
m,v,n=struct.unpack_from('<4sII',raw,0);assert m==b'glTF' and v==2 and n==len(raw)
l,t=struct.unpack_from('<II',raw,12);assert t==0x4e4f534a
j=json.loads(raw[20:20+l]);off=20+l;sz,t=struct.unpack_from('<II',raw,off);assert t==0x004e4942
original=raw[off+8:off+8+sz]
assert len(j['buffers'])==1 and len(original)>=j['buffers'][0]['byteLength']
cap=12*1024*1024
chunks=[];cur=bytearray()
for view in j['bufferViews']:
 assert view['buffer']==0
 start=view.get('byteOffset',0);length=view['byteLength']
 if len(cur)+length+4>cap and cur:chunks.append(cur);cur=bytearray()
 pad=(-len(cur))%4;cur.extend(bytes(pad))
 view['buffer']=len(chunks);view['byteOffset']=len(cur);cur.extend(original[start:start+length])
if cur:chunks.append(cur)
j['buffers']=[]
for i,data in enumerate(chunks):
 uri=f'complete-v9-{i}.bin';(out/uri).write_bytes(data);j['buffers'].append({'uri':uri,'byteLength':len(data)})
(out/'marshal-complete-v9.gltf').write_text(json.dumps(j,separators=(',',':')))
# verify byte identity for each bufferView independent of original offset
oldj=json.loads(raw[20:20+l]);expected=oldj['bufferViews']
for a,b in zip(expected,j['bufferViews']):
 assert original[a.get('byteOffset',0):a.get('byteOffset',0)+a['byteLength']]==chunks[b['buffer']][b['byteOffset']:b['byteOffset']+b['byteLength']]
r={'source_sha256':hashlib.sha256(raw).hexdigest(),'bufferViews':len(expected),'exact_byte_equivalence':True,'parts':[{'file':x.name,'size':x.stat().st_size,'sha256':hashlib.sha256(x.read_bytes()).hexdigest()} for x in out.iterdir()]}
(P/'split-audit.json').write_text(json.dumps(r,indent=2));print(r)
