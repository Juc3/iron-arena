"""Join synchronized Blender glTF scene tracks into a single standard glTF animation."""
import json,struct,sys
from pathlib import Path
p=Path(sys.argv[1]); b=p.read_bytes(); magic,version,total,n,typ=struct.unpack_from('<4sIIII',b)
assert (magic,version,total,typ)==(b'glTF',2,len(b),0x4e4f534a)
g=json.loads(b[20:20+n]); tail=b[20+n:]
clip=dict(name='Praetor_Maul_Overhead',channels=[],samplers=[])
used=set()
for a in g.get('animations',[]):
 offset=len(clip['samplers'])
 for c in a['channels']:
  track=(c['target']['node'],c['target']['path']); assert track not in used,track
  used.add(track);c['sampler']+=offset;clip['channels'].append(c)
 clip['samplers']+=a['samplers']
assert len(used)>=16
g['animations']=[clip]
d=json.dumps(g,separators=(',',':')).encode();d+=b' '*(-len(d)%4)
p.write_bytes(struct.pack('<4sIIII',magic,version,20+len(d)+len(tail),len(d),typ)+d+tail)
tri=sum(g['accessors'][p['indices']]['count']//3 for m in g['meshes'] for p in m['primitives'])
print('triangles',tri,'draw primitives',sum(len(m['primitives']) for m in g['meshes']),'tracks',len(used),'samples',max(g['accessors'][s['input']]['count'] for s in clip['samplers']))
assert tri<20000
