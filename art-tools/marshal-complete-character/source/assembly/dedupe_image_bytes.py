"""Lossless GLB compaction: duplicate embedded image buffer views only. Same byte content and accessor payloads."""
import json,struct,pathlib,hashlib,sys
P=pathlib.Path(__file__).resolve().parent;f=P/'marshal-complete-v9.glb';old=f.read_bytes()
n,t=struct.unpack_from('<II',old,12);j=json.loads(old[20:20+n]);sz,t=struct.unpack_from('<II',old,20+n);buf=old[28+n:28+n+sz]
assert len(j['buffers'])==1
v=j['bufferViews'];orig=[(x.get('byteOffset',0),x['byteLength']) for x in v]
def view_data(i):o,n=orig[i];return buf[o:o+n]
seen={};dup={}
for im in j.get('images',[]):
 i=im['bufferView'];d=view_data(i);key=(im.get('mimeType'),hashlib.sha256(d).hexdigest())
 if key in seen:
  k=seen[key];assert view_data(k)==d
  if k!=i:dup[i]=k
 else:seen[key]=i
if not dup:
 print('no duplicate image buffers');sys.exit()
new=bytearray()
for i,x in enumerate(v):
 if i in dup:continue
 assert x['buffer']==0
 new.extend(bytes((-len(new))%4));x['byteOffset']=len(new);new.extend(view_data(i))
for i,k in dup.items():v[i]['byteOffset']=v[k]['byteOffset']
for i,x in enumerate(v):
 o=x['byteOffset'];assert new[o:o+x['byteLength']]==view_data(i)
new.extend(bytes((-len(new))%4));j['buffers'][0]['byteLength']=len(new)
js=json.dumps(j,separators=(',',':')).encode();js+=b' '*((-len(js))%4)
raw=struct.pack('<4sII',b'glTF',2,12+8+len(js)+8+len(new))+struct.pack('<II',len(js),0x4e4f534a)+js+struct.pack('<II',len(new),0x004e4942)+new
if len(raw)<len(old):
 f.write_bytes(raw)
 man=json.loads((P/'assembly-manifest.json').read_text());man['final_glb_sha256']=hashlib.sha256(raw).hexdigest();(P/'assembly-manifest.json').write_text(json.dumps(man,indent=2))
report={'original_size':len(old),'compacted_size':len(raw),'original_sha256':hashlib.sha256(old).hexdigest(),'compacted_sha256':hashlib.sha256(raw).hexdigest(),'duplicate_image_buffer_views':dup,'every_buffer_view_byte_identical':True}
(P/'dedupe-audit.json').write_text(json.dumps(report,indent=2));print(report)
