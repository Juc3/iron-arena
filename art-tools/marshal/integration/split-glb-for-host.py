#!/usr/bin/env python3
"""Lossless external glTF split: preserve indexed bufferViews, data and materials.
Writes several <= 20MiB buffer files. No mesh decoding, texture alteration, or data loss.
"""
import json, struct, pathlib, sys, hashlib
src=pathlib.Path(sys.argv[1]);out=pathlib.Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
limit=20*1024*1024
data=src.read_bytes();magic,version,length=struct.unpack_from('<III',data);assert magic==0x46546C67 and version==2 and length==len(data)
off=12;doc=None;blob=None
while off<len(data):
 n,kind=struct.unpack_from('<II',data,off);off+=8;chunk=data[off:off+n];off+=n
 if kind==0x4E4F534A:doc=json.loads(chunk)
 elif kind==0x004E4942:blob=chunk
assert doc and blob is not None and len(doc['buffers'])==1 and not doc['buffers'][0].get('uri')
assert not {'EXT_meshopt_compression'} & set(doc.get('extensionsUsed',[])),'extension needs buffer-offset-aware handling'
buffers=[];buf=bytearray();orig=[];expected=[]
for view in doc['bufferViews']:
 start=view.get('byteOffset',0);length=view['byteLength'];assert view['buffer']==0 and start+length<=len(blob)
 raw=blob[start:start+length];orig.append(raw);expected.append(hashlib.sha256(raw).hexdigest())
 assert length<=limit,f'One bufferView exceeds {limit}: {length}'
 pad=(-len(buf))%4
 if len(buf)+pad+length>limit:
  buffers.append(buf);buf=bytearray();pad=0
 buf.extend(bytes(pad));view['buffer']=len(buffers);view['byteOffset']=len(buf);buf.extend(raw)
if buf:buffers.append(buf)
doc['buffers']=[{'uri':f'marshal-buffer-{i:02d}.bin','byteLength':len(b)} for i,b in enumerate(buffers)]
for i,b in enumerate(buffers):
 (out/doc['buffers'][i]['uri']).write_bytes(b)
# Every view must remain byte-identical, including compressed image source bytes.
for i,view in enumerate(doc['bufferViews']):
 start=view['byteOffset'];new=buffers[view['buffer']][start:start+view['byteLength']]
 assert new==orig[i] and hashlib.sha256(new).hexdigest()==expected[i]
(out/'marshal.gltf').write_text(json.dumps(doc,separators=(',',':')))
(out/'model.json').write_text('{"file":"marshal.gltf"}\n')
print(json.dumps({'input':str(src),'inputSize':len(data),'buffers':[(f,v['byteLength']) for f,v in enumerate(doc['buffers'])],'viewsVerified':len(expected),'gltfSize':(out/'marshal.gltf').stat().st_size,'totalExternalBytes':sum(len(x) for x in buffers)},indent=2))
