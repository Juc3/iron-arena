"""Offline lazy packets for original game visual geometry.

Version IAH1, quantized delta-varint arrays. Only streamed when a heavy item is
selected; no initial all-model fetch or procedural mesh construction in browser.
"""
import json,struct,sys
from pathlib import Path
src=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
data=json.loads(src.read_text())
def pack(values,scale,stride):
 prev=[0]*stride;b=bytearray()
 for i,x in enumerate(values):
  j=i%stride;n=round(x*scale);d=n-prev[j];prev[j]=n
  v=-d*2-1 if d<0 else d*2
  while v>=128:b.append((v&127)|128);v>>=7
  b.append(v)
 return b
for id,obj in data.items():
 payload=bytearray();head={'id':id,'name':obj['name'],'motion':obj['motion'],'meshes':[]}
 for m in obj['meshes']:
  # Deduplicate exact quantized tuples offline. Unused color and UV attributes
  # are omitted only when the actual material never reads those buffers.
  use_color=bool(m['material']['vertexColors'])
  use_uv=m['key'] not in ('hot','crystal','jadeCrystal')
  roles=[('position',1000000,3),('normal',32767,3)]
  if use_uv:roles.append(('uv',65536,2))
  if use_color:roles.append(('color',65535,3))
  values={key:[] for key,_,_ in roles};remap={};lookup={};indices=[]
  for i in m['index']:
   if i in remap:
    indices.append(remap[i]);continue
   # Source geometry can repeat vertices across separately authored details.
   # Dedup with the full quantized attribute tuple, never only positions.
   tup=tuple(round(v*scale) for key,scale,stride in roles for v in m[key][i*stride:(i+1)*stride])
   keys=tup
   if keys in lookup:new=lookup[keys]
   else:
    new=len(values['position'])//3;lookup[keys]=new
    pos=0
    for key,scale,stride in roles:
     values[key].extend(v/scale for v in tup[pos:pos+stride]);pos+=stride
   remap[i]=new;indices.append(new)
  h={'key':m['key'],'name':m['name'],'group':m['group'],'count':len(values['position'])//3,'indexCount':len(indices),'arrays':{}}
  for key,scale,stride in roles+[('index',1,1)]:
   packed=pack(indices if key=='index' else values[key],scale,stride)
   h['arrays'][key]={'offset':len(payload),'length':len(packed)};payload.extend(packed)
  head['meshes'].append(h)
 j=json.dumps(head,separators=(',',':')).encode()
 file=out/(id+'.iah');file.write_bytes(struct.pack('<4sI',b'IAH1',len(j))+j+payload)
 print(id,file.stat().st_size,'bytes')
