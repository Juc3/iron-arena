import struct,json,hashlib,io,collections,sys
from PIL import Image
from pathlib import Path
def parse(p):
 b=Path(p).read_bytes(); length,typ=struct.unpack_from('<II',b,12); j=json.loads(b[20:20+length]); bin=memoryview(b)[28+length:]
 ims=[]
 for i,im in enumerate(j['images']):
  v=j['bufferViews'][im['bufferView']]; z=bin[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]; img=Image.open(io.BytesIO(z)); ims.append(dict(i=i,sha=hashlib.sha256(z).hexdigest(),bytes=len(z),size=img.size,mime=im.get('mimeType')))
 textures=[]
 for i,t in enumerate(j['textures']):
  source=t['source']; sam=j.get('samplers',[])[t['sampler']] if 'sampler' in t else {}
  # defaults per GLTFLoader
  sampler={k:sam.get(k,d) for k,d in [('magFilter',9729),('minFilter',9987),('wrapS',10497),('wrapT',10497)]}
  textures.append(dict(i=i,image=source,sha=ims[source]['sha'],sampler=sampler,mime=ims[source]['mime'],ext=t.get('extensions',{})))
 # recursively identify texture slots with texCoord/transform and semantic colourspace
 uses=collections.defaultdict(list)
 def visit(o,p,mi):
  if isinstance(o,dict):
   for k,v in o.items():
    if k.endswith('Texture') and isinstance(v,dict) and 'index' in v:
     uses[v['index']].append(dict(mat=mi,slot='.'.join(p+[k]),uv=v.get('texCoord',0),ext=v.get('extensions',{}),scale=v.get('scale'),strength=v.get('strength')))
    visit(v,p+[k],mi)
  elif isinstance(o,list):
   for v in o:visit(v,p,mi)
 for i,m in enumerate(j['materials']):visit(m,[],i)
 for t in textures:t['uses']=uses[t['i']]
 return ims,textures
a,b=parse('hip-armor-audit/marshal-dark-medial-tassets.glb'),parse('human-upper-body-work/valve-native-glove/target-interface/full-character/marshal-valve-native-main-only-diagnostic.glb')
srcims={im['sha']:im for im in a[0]}
matches=[]
for n in b[1]:
 ms=[s['i'] for s in a[1] if all(s[k]==n[k] for k in ('sha','sampler','mime','ext'))]
 matches.append({'native':n['i'],'source':ms,'nativeUses':n['uses'],'sourceUses':[a[1][s]['uses'] for s in ms]})
shared=[i for i in b[0] if i['sha'] in srcims]; unique=[i for i in b[0] if i['sha'] not in srcims]
def stats(l):return {'images':len(l),'compressed':sum(i['bytes'] for i in l),'rgba':sum(i['size'][0]*i['size'][1]*4 for i in l)}
out={'original':stats(a[0]),'native':stats(b[0]),'shared':stats(shared),'unique':stats(unique),'textureMatches':matches, 'unmatchedImages':unique}
Path('native-texture-sharing-audit/measurement.json').write_text(json.dumps(out,indent=2))
print(json.dumps({k:v for k,v in out.items() if k!='textureMatches'},indent=2))
print('matches',sum(bool(x['source']) for x in matches),'/',len(matches),'multiple',[(x['native'],x['source']) for x in matches if len(x['source'])>1])
